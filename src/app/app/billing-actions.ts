"use server";

import { redirect } from "next/navigation";
import { PLANS, priceEnv, TRIAL_DAYS, type PlanId } from "@/lib/plans";
import { applyPendingCredits, referralCoupon, referrerByCode } from "@/lib/referrals";
import { siteUrl } from "@/lib/site";
import { stripe } from "@/lib/stripe";
import { createAdminClient, requireUser } from "@/lib/supabase/server";

/** Upgrade: Stripe Checkout for a DeskPop subscription (14-day trial the first time). */
export async function startCheckout(plan: Exclude<PlanId, "free">, interval: "monthly" | "yearly") {
  const { supabase, userId } = await requireUser();
  const price = priceEnv(plan, interval);
  if (!PLANS[plan] || !price || !process.env.STRIPE_SECRET_KEY) redirect("/app/billing?error=unavailable");
  const { data: biz } = await supabase.from("businesses").select("name, email, stripe_customer_id, stripe_subscription_id, referred_by").eq("owner_id", userId).maybeSingle();
  const { data: claims } = await supabase.auth.getClaims();
  let customer = biz?.stripe_customer_id;
  if (!customer) {
    const c = await stripe<{ id: string }>("customers", { email: (claims?.claims?.email as string) || biz?.email || undefined, name: biz?.name || undefined, "metadata[owner_id]": userId });
    customer = c.id;
    await createAdminClient().from("businesses").upsert({ owner_id: userId, stripe_customer_id: customer }, { onConflict: "owner_id" });
  }
  // invited: the first paid month is free (Stripe won't take a coupon and promotion codes together)
  const firstMonthFree = !biz?.stripe_subscription_id && !!biz?.referred_by && !!(await referrerByCode(biz.referred_by));
  const discount = firstMonthFree ? { "discounts[0][coupon]": await referralCoupon() } : { allow_promotion_codes: true };
  // free months you've earned by inviting friends, now that you have a Stripe customer to put them on
  await applyPendingCredits(userId).catch(() => {});
  const base = await siteUrl();
  const session = await stripe<{ url: string }>("checkout/sessions", {
    mode: "subscription",
    customer,
    client_reference_id: userId,
    "line_items[0][price]": price,
    "line_items[0][quantity]": 1,
    "subscription_data[metadata][owner_id]": userId,
    ...(biz?.stripe_subscription_id ? {} : { "subscription_data[trial_period_days]": TRIAL_DAYS }),
    ...discount,
    success_url: `${base}/app/billing?done=1`,
    cancel_url: `${base}/app/billing`,
  });
  redirect(session.url);
}

/** Manage billing: Stripe's customer portal (change plan, card, invoices, cancel). `cancel` opens straight on "Cancel your plan". */
export async function openBillingPortal(flow?: "cancel") {
  const { supabase, userId } = await requireUser();
  const { data: biz } = await supabase.from("businesses").select("stripe_customer_id, stripe_subscription_id").eq("owner_id", userId).maybeSingle();
  if (!biz?.stripe_customer_id || !process.env.STRIPE_SECRET_KEY) redirect("/app/billing");
  const back = `${await siteUrl()}/app/billing`;
  const cancel =
    flow === "cancel" && biz.stripe_subscription_id
      ? {
          "flow_data[type]": "subscription_cancel",
          "flow_data[subscription_cancel][subscription]": biz.stripe_subscription_id,
          "flow_data[after_completion][type]": "redirect",
          "flow_data[after_completion][redirect][return_url]": `${back}?cancelled=1`,
        }
      : {};
  const session = await stripe<{ url: string }>("billing_portal/sessions", { customer: biz.stripe_customer_id, return_url: back, ...cancel });
  redirect(session.url);
}

/** Back to Free for a paid plan with no Stripe subscription behind it (set by hand, e.g. a gift or a test account). Subscribers cancel in Stripe. */
export async function switchToFree() {
  const { supabase, userId } = await requireUser();
  const { data: biz } = await supabase.from("businesses").select("plan, plan_status, stripe_subscription_id").eq("owner_id", userId).maybeSingle();
  if (biz?.stripe_subscription_id && ["active", "trialing", "past_due"].includes(biz.plan_status ?? "")) redirect("/app/billing");
  await createAdminClient().from("businesses").update({ plan: "free" }).eq("owner_id", userId);
  redirect("/app/billing?cancelled=1");
}

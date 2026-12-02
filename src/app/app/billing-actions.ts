"use server";

import { redirect } from "next/navigation";
import { PLANS, priceEnv, TRIAL_DAYS, type PlanId } from "@/lib/plans";
import { siteUrl } from "@/lib/site";
import { stripe } from "@/lib/stripe";
import { createAdminClient, requireUser } from "@/lib/supabase/server";

/** Upgrade: Stripe Checkout for a SoloDesk subscription (14-day trial the first time). */
export async function startCheckout(plan: Exclude<PlanId, "free">, interval: "monthly" | "yearly") {
  const { supabase, userId } = await requireUser();
  const price = priceEnv(plan, interval);
  if (!PLANS[plan] || !price || !process.env.STRIPE_SECRET_KEY) redirect("/app/billing?error=unavailable");
  const { data: biz } = await supabase.from("businesses").select("name, email, stripe_customer_id, stripe_subscription_id").eq("owner_id", userId).maybeSingle();
  const { data: claims } = await supabase.auth.getClaims();
  let customer = biz?.stripe_customer_id;
  if (!customer) {
    const c = await stripe<{ id: string }>("customers", { email: (claims?.claims?.email as string) || biz?.email || undefined, name: biz?.name || undefined, "metadata[owner_id]": userId });
    customer = c.id;
    await createAdminClient().from("businesses").upsert({ owner_id: userId, stripe_customer_id: customer }, { onConflict: "owner_id" });
  }
  const base = await siteUrl();
  const session = await stripe<{ url: string }>("checkout/sessions", {
    mode: "subscription",
    customer,
    client_reference_id: userId,
    "line_items[0][price]": price,
    "line_items[0][quantity]": 1,
    "subscription_data[metadata][owner_id]": userId,
    ...(biz?.stripe_subscription_id ? {} : { "subscription_data[trial_period_days]": TRIAL_DAYS }),
    allow_promotion_codes: true,
    success_url: `${base}/app/billing?done=1`,
    cancel_url: `${base}/app/billing`,
  });
  redirect(session.url);
}

/** Manage billing: Stripe's customer portal (change plan, card, invoices, cancel). */
export async function openBillingPortal() {
  const { supabase, userId } = await requireUser();
  const { data: biz } = await supabase.from("businesses").select("stripe_customer_id").eq("owner_id", userId).maybeSingle();
  if (!biz?.stripe_customer_id || !process.env.STRIPE_SECRET_KEY) redirect("/app/billing");
  const session = await stripe<{ url: string }>("billing_portal/sessions", { customer: biz.stripe_customer_id, return_url: `${await siteUrl()}/app/billing` });
  redirect(session.url);
}

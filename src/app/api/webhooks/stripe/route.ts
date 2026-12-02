import { NextResponse } from "next/server";
import { markInvoicePaid } from "@/lib/payments";
import { priceEnv } from "@/lib/plans";
import { stripe, verifyStripeSignature } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * Stripe webhook, two kinds of event at one address:
 *  - connected accounts (a sole trader's Stripe): a finished card payment marks its invoice paid; account.updated switches "Pay now" on
 *  - your own account: SoloDesk subscriptions (checkout.session.completed, customer.subscription.*) set each business's plan
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyStripeSignature(raw, req.headers.get("stripe-signature"))) return new NextResponse("Bad signature", { status: 400 });
  const event = JSON.parse(raw) as { type: string; account?: string; data: { object: Record<string, unknown> } };
  const obj = event.data.object;
  if (event.type === "checkout.session.completed" && obj.payment_status === "paid") {
    const invoiceId = (obj.metadata as Record<string, string> | undefined)?.invoice_id;
    if (invoiceId && /^[0-9a-f-]{36}$/.test(invoiceId)) {
      // only if the payment came through that invoice owner's own connected account
      const { data } = await createAdminClient().from("invoices").select("owner_id").eq("id", invoiceId).maybeSingle();
      const { data: biz } = data ? await createAdminClient().from("businesses").select("stripe_account_id").eq("owner_id", data.owner_id).maybeSingle() : { data: null };
      if (biz?.stripe_account_id && biz.stripe_account_id === event.account) await markInvoicePaid(invoiceId);
    }
  }
  if (event.type === "account.updated" && typeof obj.id === "string") {
    await createAdminClient().from("businesses").update({ stripe_ready: obj.charges_enabled === true }).eq("stripe_account_id", obj.id);
  }

  // SoloDesk's own subscriptions (your platform account's events, no `account`)
  if (!event.account) {
    if (event.type === "checkout.session.completed" && obj.mode === "subscription" && typeof obj.subscription === "string") {
      await syncSubscription(obj.subscription);
    }
    if (event.type.startsWith("customer.subscription.") && typeof obj.id === "string") await syncSubscription(obj.id, event.type === "customer.subscription.deleted");
  }
  return NextResponse.json({ received: true });
}

/** Copies a subscription's plan and status onto the business it belongs to. */
async function syncSubscription(id: string, deleted = false) {
  type Sub = { id: string; customer: string; status: string; metadata?: { owner_id?: string }; current_period_end?: number; items: { data: { price: { id: string }; current_period_end?: number }[] } };
  const sub = await stripe<Sub>(`subscriptions/${id}`, {}, { method: "GET" });
  const priceId = sub.items.data[0]?.price.id;
  const plan = (["solo", "pro"] as const).find((p) => [priceEnv(p, "monthly"), priceEnv(p, "yearly")].includes(priceId)) ?? "free";
  const end = sub.items.data[0]?.current_period_end ?? sub.current_period_end;
  const fields = {
    plan: deleted || sub.status === "canceled" ? "free" : plan,
    plan_status: deleted ? "canceled" : sub.status,
    plan_renews_at: end ? new Date(end * 1000).toISOString() : null,
    stripe_subscription_id: sub.id,
    stripe_customer_id: sub.customer,
  };
  const db = createAdminClient();
  const owner = sub.metadata?.owner_id;
  if (owner) await db.from("businesses").update(fields).eq("owner_id", owner);
  else await db.from("businesses").update(fields).eq("stripe_customer_id", sub.customer);
}

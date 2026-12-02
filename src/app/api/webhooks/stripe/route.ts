import { NextResponse } from "next/server";
import { markInvoicePaid } from "@/lib/payments";
import { verifyStripeSignature } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * Stripe (Connect) webhook: a finished card payment marks its invoice paid; a connected account becoming able to take
 * payments switches on "Pay now" for that business. Point a Connect webhook at /api/webhooks/stripe for
 * checkout.session.completed and account.updated.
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
  return NextResponse.json({ received: true });
}

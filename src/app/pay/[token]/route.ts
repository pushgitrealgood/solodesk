import { NextResponse } from "next/server";
import { can } from "@/lib/plans";
import { isToken } from "@/lib/share";
import { siteUrl } from "@/lib/site";
import { stripe, stripeReady } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";

/** "Pay now by card": a Stripe Checkout page on the sole trader's own Stripe account, for the invoice total. */
export async function GET(_req: Request, { params }: RouteContext<"/pay/[token]">) {
  const { token } = await params;
  const back = `${await siteUrl()}/i/${token}`;
  if (!isToken(token) || !stripeReady()) return NextResponse.redirect(back);
  const db = createAdminClient();
  const { data: inv } = await db.from("invoices").select("id, number, total, status, owner_id, client_id").eq("share_token", token).maybeSingle();
  if (!inv || inv.status !== "sent" || Number(inv.total) <= 0) return NextResponse.redirect(back);
  const [{ data: biz }, { data: client }] = await Promise.all([
    db.from("businesses").select("name, stripe_account_id, stripe_ready, plan, plan_status").eq("owner_id", inv.owner_id).maybeSingle(),
    inv.client_id ? db.from("clients").select("email").eq("id", inv.client_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  if (!biz?.stripe_account_id || !biz.stripe_ready || !can(biz, "card_payments")) return NextResponse.redirect(back);
  try {
    const session = await stripe<{ url: string }>(
      "checkout/sessions",
      {
        mode: "payment",
        "line_items[0][quantity]": 1,
        "line_items[0][price_data][currency]": "gbp",
        "line_items[0][price_data][unit_amount]": Math.round(Number(inv.total) * 100),
        "line_items[0][price_data][product_data][name]": `Invoice ${inv.number}${biz.name ? ` · ${biz.name}` : ""}`,
        "metadata[invoice_id]": inv.id,
        "payment_intent_data[metadata][invoice_id]": inv.id,
        customer_email: client?.email || undefined,
        success_url: `${back}?paid=1`,
        cancel_url: back,
      },
      { account: biz.stripe_account_id },
    );
    return NextResponse.redirect(session.url, 303);
  } catch {
    return NextResponse.redirect(back);
  }
}

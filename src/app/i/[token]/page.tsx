import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvoiceBadge } from "@/components/badges";
import { InvoiceDocument } from "@/components/InvoiceDocument";
import { PrintButton } from "@/components/ui";
import { can } from "@/lib/plans";
import { stripeReady } from "@/lib/stripe";
import { isToken, recordView } from "@/lib/share";
import { createAdminClient } from "@/lib/supabase/server";
import type { Invoice } from "@/lib/types";

export const metadata: Metadata = { title: "Invoice", robots: { index: false, follow: false } };

/** One invoice from its private link (emailed to the client): view, print / save PDF, and pay by card when set up. */
export default async function SharedInvoice({ params, searchParams }: PageProps<"/i/[token]">) {
  const { token } = await params;
  const { paid } = await searchParams;
  if (!isToken(token)) notFound();
  const db = createAdminClient();
  const { data: invoice } = await db.from("invoices").select("*").eq("share_token", token).neq("status", "draft").maybeSingle<Invoice & { owner_id: string }>();
  if (!invoice) notFound();
  const [{ data: business }, { data: client }] = await Promise.all([
    db.from("businesses").select("name, your_name, address, email, phone, payment_details, logo_url, stripe_ready, stripe_account_id, plan, plan_status").eq("owner_id", invoice.owner_id).maybeSingle(),
    invoice.client_id ? db.from("clients").select("name, contact_name, address, email").eq("id", invoice.client_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  await recordView("invoices", invoice);
  const canPay = invoice.status === "sent" && Number(invoice.total) > 0 && stripeReady() && business?.stripe_ready && business.stripe_account_id && can(business, "card_payments");

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-6">
      {paid && invoice.status !== "paid" && <p className="no-print rounded-md bg-good-soft px-4 py-2.5 text-sm text-good">Thank you, your payment is going through. This page will show Paid shortly.</p>}
      <div className="no-print flex flex-wrap items-center gap-3">
        <span className="font-semibold">
          {business?.name} · Invoice {invoice.number}
        </span>
        <InvoiceBadge status={invoice.status} dueDate={invoice.due_date} />
        <span className="ml-auto flex gap-2">
          {canPay && (
            <a href={`/pay/${token}`} className="btn">
              Pay now by card
            </a>
          )}
          <PrintButton />
        </span>
      </div>
      <InvoiceDocument invoice={invoice} business={business} client={client} />
    </div>
  );
}

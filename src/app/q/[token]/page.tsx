import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuoteDocument } from "@/components/InvoiceDocument";
import { PrintButton } from "@/components/ui";
import { isToken, recordView } from "@/lib/share";
import { createAdminClient } from "@/lib/supabase/server";
import type { Quote } from "@/lib/types";
import { Respond } from "./Respond";

export const metadata: Metadata = { title: "Quote", robots: { index: false, follow: false } };

/** One quote from its private link: read it, then accept (with your name) or decline, confirming with the client-page PIN. */
export default async function SharedQuote({ params, searchParams }: PageProps<"/q/[token]">) {
  const { token } = await params;
  const { respond } = await searchParams;
  const initial = respond === "accepted" || respond === "declined" ? respond : null;
  if (!isToken(token)) notFound();
  const db = createAdminClient();
  const { data: quote } = await db.from("quotes").select("*").eq("share_token", token).neq("status", "draft").maybeSingle<Quote & { owner_id: string }>();
  if (!quote) notFound();
  const [{ data: business }, { data: clientRow }] = await Promise.all([
    db.from("businesses").select("name, your_name, address, email, phone, payment_details, logo_url").eq("owner_id", quote.owner_id).maybeSingle(),
    db.from("clients").select("name, contact_name, address, email, pin_hash").eq("id", quote.client_id).maybeSingle(),
  ]);
  // the PIN hash stays on the server: only whether there is one goes to the page
  const needsPin = !!clientRow?.pin_hash;
  const client = clientRow ? { name: clientRow.name, contact_name: clientRow.contact_name, address: clientRow.address, email: clientRow.email } : null;
  await recordView("quotes", quote);

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-6">
      <div className="no-print flex items-center gap-3">
        <span className="font-semibold">
          {business?.name} · Quote {quote.number}
        </span>
        <span className="ml-auto">
          <PrintButton />
        </span>
      </div>
      <QuoteDocument quote={quote} business={business} client={client} />
      {quote.status === "sent" && (
        <Respond token={token} defaultName={clientRow?.contact_name ?? ""} needsPin={needsPin} business={business?.name || "us"} initial={initial} />
      )}
    </div>
  );
}

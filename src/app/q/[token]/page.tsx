import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuoteDocument } from "@/components/InvoiceDocument";
import { PrintButton } from "@/components/ui";
import { isToken, recordView } from "@/lib/share";
import { createAdminClient } from "@/lib/supabase/server";
import type { Quote } from "@/lib/types";
import { respondByLink } from "./actions";

export const metadata: Metadata = { title: "Quote", robots: { index: false, follow: false } };

/** One quote from its private link: read it, then accept (with your name) or decline. */
export default async function SharedQuote({ params }: PageProps<"/q/[token]">) {
  const { token } = await params;
  if (!isToken(token)) notFound();
  const db = createAdminClient();
  const { data: quote } = await db.from("quotes").select("*").eq("share_token", token).neq("status", "draft").maybeSingle<Quote & { owner_id: string }>();
  if (!quote) notFound();
  const [{ data: business }, { data: client }] = await Promise.all([
    db.from("businesses").select("name, your_name, address, email, phone, payment_details, logo_url").eq("owner_id", quote.owner_id).maybeSingle(),
    db.from("clients").select("name, contact_name, address, email").eq("id", quote.client_id).maybeSingle(),
  ]);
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
        <form action={respondByLink.bind(null, token)} className="no-print flex flex-wrap items-end gap-2 rounded-md border border-line bg-paper p-4">
          <label className="min-w-48 flex-1">
            <span className="label">Your name, to accept</span>
            <input name="name" className="input" defaultValue={client?.contact_name ?? ""} autoComplete="name" />
          </label>
          <button name="decision" value="accepted" className="btn">
            Accept quote
          </button>
          <button name="decision" value="declined" className="btn-quiet">
            Decline
          </button>
        </form>
      )}
    </div>
  );
}

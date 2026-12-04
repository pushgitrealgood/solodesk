import Link from "next/link";
import { notFound } from "next/navigation";
import { QuoteDocument } from "@/components/InvoiceDocument";
import { InvoiceItems } from "@/components/InvoiceItems";
import { ConfirmSubmit, PrintButton, Submit } from "@/components/ui";
import { date } from "@/lib/format";
import { requireUser } from "@/lib/supabase/server";
import type { Business, Client, Quote } from "@/lib/types";
import { deleteQuote, markQuoteResponse, markQuoteSent, saveQuote, sendToClientPage, setQuoteOnPage, setQuoteStatus } from "../../actions";
import { sendQuoteEmail } from "../../email-actions";
import { BackLink } from "@/components/BackLink";
import { SendPanel } from "@/components/SendPanel";
import { emailReady } from "@/lib/email";
import { baseUrlFor } from "@/lib/whitelabel";

export const metadata = { title: "Quote" };

const TONE = { draft: "bg-line text-muted", sent: "bg-warn-soft text-warn", accepted: "bg-good-soft text-good", declined: "bg-bad-soft text-bad" };
const LABEL = { draft: "Draft", sent: "Sent", accepted: "Accepted", declined: "Declined" };

export default async function QuotePage({ params }: PageProps<"/app/quotes/[id]">) {
  const { id } = await params;
  const { supabase, userId } = await requireUser();
  const { data: quote } = await supabase.from("quotes").select("*").eq("id", id).maybeSingle<Quote>();
  if (!quote) notFound();
  const [{ data: business }, { data: client }] = await Promise.all([
    supabase.from("businesses").select("*").eq("owner_id", userId).maybeSingle<Business>(),
    supabase.from("clients").select("*").eq("id", quote.client_id).maybeSingle<Client>(),
  ]);
  const editable = quote.status === "draft" || quote.status === "sent";

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center gap-3">
        <BackLink fallback="/app/quotes">← Back</BackLink>
        <h1 className="h1">Quote {quote.number}</h1>
        <span className={`pill ${TONE[quote.status]}`}>{LABEL[quote.status]}</span>
        <div className="ml-auto flex flex-wrap gap-2">
          <PrintButton />
          {(quote.status === "draft" || quote.status === "sent") && (
            <>
              <form action={markQuoteResponse.bind(null, quote.id, "accepted")}>
                <ConfirmSubmit
                  className="btn"
                  message={`Mark quote ${quote.number} as accepted? This starts the project${quote.deposit_percent > 0 ? ` and adds the ${quote.deposit_percent}% deposit invoice` : ""}, as if ${client?.contact_name || client?.name || "the client"} had accepted it online.`}
                >
                  Mark as accepted
                </ConfirmSubmit>
              </form>
              <form action={markQuoteResponse.bind(null, quote.id, "declined")}>
                <ConfirmSubmit className="btn-quiet" message={`Mark quote ${quote.number} as declined?`}>
                  Mark as declined
                </ConfirmSubmit>
              </form>
            </>
          )}
          {(quote.status === "sent" || quote.status === "declined") && (
            <form action={setQuoteStatus}>
              <input type="hidden" name="id" value={quote.id} />
              <input type="hidden" name="status" value="draft" />
              <Submit className="btn-quiet">{quote.status === "sent" ? "Take back to draft" : "Reopen as draft"}</Submit>
            </form>
          )}
        </div>
      </div>
      {quote.status === "sent" && (
        <p className="no-print text-sm text-muted">
          {client?.contact_name || client?.name} can accept or decline it {quote.on_client_page ? "on their client page or " : ""}from the private link.{" "}
          When they accept, the project starts{quote.deposit_percent > 0 ? " and the deposit invoice is sent" : ""}.
        </p>
      )}
      {quote.status === "accepted" && (
        <p className="no-print text-sm text-good">
          Accepted by {quote.accepted_by} on {date(quote.responded_at)}.{" "}
          {quote.project_id && (
            <Link href={`/app/projects/${quote.project_id}`} className="link">
              Go to the project
            </Link>
          )}
        </p>
      )}

      {(quote.status === "draft" || quote.status === "sent") && (
        <SendPanel
          kind="quote"
          draft={quote.status === "draft"}
          sendToPage={sendToClientPage.bind(null, "quotes", quote.id)}
          markSent={markQuoteSent.bind(null, quote.id)}
          onPage={quote.on_client_page}
          setOnPage={setQuoteOnPage.bind(null, quote.id)}
          emailAction={sendQuoteEmail.bind(null, quote.id)}
          emailReady={emailReady()}
          emailOff={business?.email_on === false}
          clientName={client?.contact_name || client?.name || "the client"}
          clientEmail={client?.email ?? ""}
          portalOn={!!client?.pin_hash}
          link={`${await baseUrlFor(business)}/q/${quote.share_token}`}
          emailedAt={quote.emailed_at}
          viewedAt={quote.viewed_at}
          viewCount={quote.view_count}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {editable && (
          <form action={saveQuote} className="no-print card h-fit space-y-4 lg:col-span-2">
            <h2 className="h2">Edit</h2>
            <input type="hidden" name="id" value={quote.id} />
            <label className="block">
              <span className="label">Title</span>
              <input name="title" className="input" defaultValue={quote.title} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label>
                <span className="label">Valid until</span>
                <input name="valid_until" type="date" className="input" defaultValue={quote.valid_until ?? ""} />
              </label>
              <label>
                <span className="label">Deposit on accepting (%)</span>
                <input name="deposit_percent" inputMode="numeric" className="input" defaultValue={quote.deposit_percent} />
              </label>
            </div>
            <InvoiceItems initial={quote.items} />
            <label className="block">
              <span className="label">Note on the quote</span>
              <textarea name="notes" rows={3} className="input" defaultValue={quote.notes} placeholder="What's included, rounds of changes, timings…" />
            </label>
            <Submit>Save</Submit>
          </form>
        )}
        <div className={editable ? "lg:col-span-3" : "lg:col-span-5"}>
          <QuoteDocument quote={quote} business={business} client={client} />
        </div>
      </div>

      {quote.status !== "accepted" && (
        <form action={deleteQuote} className="no-print text-right">
          <input type="hidden" name="id" value={quote.id} />
          <ConfirmSubmit message="Delete this quote?">Delete quote</ConfirmSubmit>
        </form>
      )}
    </div>
  );
}

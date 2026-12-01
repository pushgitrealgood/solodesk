import { date, money } from "@/lib/format";
import type { Business, Client, Invoice, InvoiceItem, Quote } from "@/lib/types";

type Biz = (Pick<Business, "name" | "your_name" | "address" | "email" | "phone" | "payment_details"> & { logo_url?: string | null }) | null;
type Who = Pick<Client, "name" | "contact_name" | "address" | "email"> | null;

/** The invoice itself, as printed: used by the editor and the client's page. Paid invoices carry a PAID stamp. */
export function InvoiceDocument({ invoice, business, client }: { invoice: Invoice; business: Biz; client: Who }) {
  const paid = invoice.status === "paid";
  return (
    <Paper
      kind="Invoice"
      number={invoice.number}
      dates={[
        ["Date", date(invoice.issue_date)],
        paid ? ["Paid", date(invoice.paid_date)] : ["Due", date(invoice.due_date)],
      ]}
      items={invoice.items}
      totalLabel={paid ? "Total paid" : "Total due"}
      total={invoice.total}
      notes={invoice.notes}
      business={business}
      client={client}
      stamp={paid ? `Paid${invoice.paid_date ? ` ${date(invoice.paid_date)}` : ""}` : undefined}
    >
      {paid ? (
        <p className="rounded-md bg-good-soft p-4 text-sm text-good print:border print:border-good">
          Paid in full{invoice.paid_date ? ` on ${date(invoice.paid_date)}` : ""}. Thank you.
        </p>
      ) : (
        business?.payment_details && (
          <div className="rounded-md bg-paper p-4 text-sm print:border print:border-line">
            <p className="label">How to pay</p>
            <p className="whitespace-pre-line">{business.payment_details}</p>
            <p className="mt-1 text-muted">Please use {invoice.number} as the reference.</p>
          </div>
        )
      )}
    </Paper>
  );
}

/** A quote, as the client sees and prints it. */
export function QuoteDocument({ quote, business, client }: { quote: Quote; business: Biz; client: Who }) {
  const deposit = quote.deposit_percent > 0 ? Math.round(Number(quote.total) * quote.deposit_percent) / 100 : 0;
  return (
    <Paper
      kind="Quote"
      number={quote.number}
      dates={[["Date", date(quote.created_at)], ...(quote.valid_until ? [["Valid until", date(quote.valid_until)] as [string, string]] : [])]}
      items={quote.items}
      totalLabel="Total"
      total={quote.total}
      notes={quote.notes}
      business={business}
      client={client}
      title={quote.title}
      stamp={quote.status === "accepted" ? "Accepted" : quote.status === "declined" ? "Declined" : undefined}
      stampTone={quote.status === "declined" ? "bad" : "good"}
    >
      {deposit > 0 && (
        <p className="rounded-md bg-paper p-4 text-sm">
          A deposit of <strong className="font-semibold">{quote.deposit_percent}%</strong> ({money(deposit)}) is due when you accept, and the rest on
          completion.
        </p>
      )}
      {quote.status === "accepted" && quote.accepted_by && (
        <p className="text-sm text-muted">
          Accepted by {quote.accepted_by}
          {quote.responded_at ? ` on ${date(quote.responded_at)}` : ""}.
        </p>
      )}
    </Paper>
  );
}

function Paper({
  kind,
  number,
  dates,
  items,
  totalLabel,
  total,
  notes,
  business,
  client,
  title,
  stamp,
  stampTone = "good",
  children,
}: {
  kind: string;
  number: string;
  dates: [string, string][];
  items: InvoiceItem[];
  totalLabel: string;
  total: number;
  notes: string;
  business: Biz;
  client: Who;
  title?: string;
  stamp?: string;
  stampTone?: "good" | "bad";
  children?: React.ReactNode;
}) {
  return (
    <article className="card space-y-8 p-6 sm:p-8 print:border-0 print:p-0">
      <header className="flex flex-wrap justify-between gap-6">
        <div>
          {business?.logo_url && (
            // eslint-disable-next-line @next/next/no-img-element -- the business's uploaded logo
            <img src={business.logo_url} alt="" className="mb-3 max-h-14 max-w-48 object-contain" />
          )}
          <p className="text-2xl font-semibold">{business?.name || "Your business"}</p>
          <p className="text-sm whitespace-pre-line text-muted">
            {[business?.your_name, business?.address, business?.email, business?.phone].filter(Boolean).join("\n")}
          </p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-light tracking-wide text-brand uppercase">{kind}</p>
          <p className="text-sm">
            <span className="text-muted">No.</span> {number}
          </p>
          {dates.map(([label, value]) => (
            <p key={label} className="text-sm">
              <span className="text-muted">{label}</span> {value}
            </p>
          ))}
        </div>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="label">{kind === "Quote" ? "For" : "Bill to"}</p>
          <p className="font-semibold">{client?.name ?? "—"}</p>
          <p className="text-sm whitespace-pre-line text-muted">{[client?.contact_name, client?.address, client?.email].filter(Boolean).join("\n")}</p>
        </div>
        {stamp && (
          <div
            aria-label={stamp}
            className={`mr-2 rotate-[-8deg] rounded-md border-[3px] px-4 py-1.5 text-center text-xl font-bold tracking-widest uppercase sm:text-2xl ${
              stampTone === "bad" ? "border-bad text-bad" : "border-good text-good"
            }`}
          >
            {stamp}
          </div>
        )}
      </div>
      {title && <p className="text-lg font-semibold">{title}</p>}
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-ink text-left">
            <th className="py-2 font-semibold">Description</th>
            <th className="py-2 text-right font-semibold">Qty</th>
            <th className="py-2 text-right font-semibold">Price</th>
            <th className="py-2 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {items.map((item, i) => (
            <tr key={i}>
              <td className="py-2.5">{item.description}</td>
              <td className="py-2.5 text-right">{item.quantity}</td>
              <td className="py-2.5 text-right">{money(item.unit_price)}</td>
              <td className="py-2.5 text-right">{money(item.quantity * item.unit_price)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-ink">
            <td colSpan={3} className="py-3 text-right font-semibold">
              {totalLabel}
            </td>
            <td className="py-3 text-right text-lg font-semibold">{money(total)}</td>
          </tr>
        </tfoot>
      </table>
      {notes && <p className="text-sm whitespace-pre-line">{notes}</p>}
      {children}
    </article>
  );
}

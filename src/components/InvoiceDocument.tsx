import { date, money } from "@/lib/format";
import type { Business, Client, Invoice } from "@/lib/types";

type Biz = Pick<Business, "name" | "your_name" | "address" | "email" | "phone" | "payment_details"> | null;
type Who = Pick<Client, "name" | "contact_name" | "address" | "email"> | null;

/** The invoice itself, as printed: used by the editor and the client's page. */
export function InvoiceDocument({ invoice, business, client }: { invoice: Invoice; business: Biz; client: Who }) {
  return (
  <article className="card space-y-8 p-6 sm:p-8 print:border-0 print:p-0">
    <header className="flex flex-wrap justify-between gap-6">
      <div>
        <p className="text-2xl font-semibold">{business?.name || "Your business"}</p>
        <p className="text-sm whitespace-pre-line text-muted">
          {[business?.your_name, business?.address, business?.email, business?.phone].filter(Boolean).join("\n")}
        </p>
      </div>
      <div className="text-right">
        <p className="text-3xl font-light tracking-wide text-brand uppercase">Invoice</p>
        <p className="text-sm">
          <span className="text-muted">No.</span> {invoice.number}
        </p>
        <p className="text-sm">
          <span className="text-muted">Date</span> {date(invoice.issue_date)}
        </p>
        <p className="text-sm">
          <span className="text-muted">Due</span> {date(invoice.due_date)}
        </p>
      </div>
    </header>
    <div>
      <p className="label">Bill to</p>
      <p className="font-semibold">{client?.name ?? "—"}</p>
      <p className="text-sm whitespace-pre-line text-muted">{[client?.contact_name, client?.address, client?.email].filter(Boolean).join("\n")}</p>
    </div>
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
        {invoice.items.map((item, i) => (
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
            Total due
          </td>
          <td className="py-3 text-right text-lg font-semibold">{money(invoice.total)}</td>
        </tr>
      </tfoot>
    </table>
    {invoice.notes && <p className="text-sm whitespace-pre-line">{invoice.notes}</p>}
    {business?.payment_details && (
      <div className="rounded-md bg-paper p-4 text-sm print:border print:border-line">
        <p className="label">How to pay</p>
        <p className="whitespace-pre-line">{business.payment_details}</p>
        <p className="mt-1 text-muted">Please use {invoice.number} as the reference.</p>
      </div>
    )}
  </article>
  );
}

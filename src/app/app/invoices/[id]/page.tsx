import Link from "next/link";
import { notFound } from "next/navigation";
import { InvoiceBadge } from "@/components/badges";
import { InvoiceItems } from "@/components/InvoiceItems";
import { ConfirmSubmit, PrintButton, Submit } from "@/components/ui";
import { date, money } from "@/lib/format";
import { requireUser } from "@/lib/supabase/server";
import type { Business, Client, Invoice } from "@/lib/types";
import { deleteInvoice, saveInvoice, setInvoiceStatus } from "../../actions";

export default async function InvoicePage({ params }: PageProps<"/app/invoices/[id]">) {
  const { id } = await params;
  const { supabase, userId } = await requireUser();
  const { data: invoice } = await supabase.from("invoices").select("*").eq("id", id).maybeSingle<Invoice>();
  if (!invoice) notFound();
  const [{ data: business }, { data: clients }, { data: projects }] = await Promise.all([
    supabase.from("businesses").select("*").eq("owner_id", userId).maybeSingle<Business>(),
    supabase.from("clients").select("*").order("name").returns<Client[]>(),
    supabase.from("projects").select("id, name, client_id").order("created_at", { ascending: false }),
  ]);
  const client = clients?.find((c) => c.id === invoice.client_id);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center gap-3">
        <Link href={client ? `/app/clients/${client.id}` : "/app#invoices"} className="text-sm text-muted hover:text-ink">
          ← {client?.name ?? "Overview"}
        </Link>
        <h1 className="h1">Invoice {invoice.number}</h1>
        <InvoiceBadge status={invoice.status} dueDate={invoice.due_date} />
        <div className="ml-auto flex flex-wrap gap-2">
          <PrintButton />
          {invoice.status === "draft" && (
            <form action={setInvoiceStatus}>
              <input type="hidden" name="id" value={invoice.id} />
              <input type="hidden" name="status" value="sent" />
              <Submit className="btn-quiet">Mark as sent</Submit>
            </form>
          )}
          {invoice.status !== "paid" ? (
            <form action={setInvoiceStatus} className="flex gap-2">
              <input type="hidden" name="id" value={invoice.id} />
              <input type="hidden" name="status" value="paid" />
              <input type="date" name="paid_date" defaultValue={today} className="input w-auto py-1.5" aria-label="Date paid" />
              <Submit className="btn">Mark as paid</Submit>
            </form>
          ) : (
            <form action={setInvoiceStatus}>
              <input type="hidden" name="id" value={invoice.id} />
              <input type="hidden" name="status" value="sent" />
              <ConfirmSubmit className="btn-quiet" message="Mark as not paid? Its income is removed from Money.">
                Not paid after all
              </ConfirmSubmit>
            </form>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <form action={saveInvoice} className="no-print card h-fit space-y-4 lg:col-span-2">
          <h2 className="h2">Edit</h2>
          <input type="hidden" name="id" value={invoice.id} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="number">
                Number
              </label>
              <input id="number" name="number" className="input" defaultValue={invoice.number} />
            </div>
            <div>
              <label className="label" htmlFor="client_id">
                Client
              </label>
              <select id="client_id" name="client_id" className="input" defaultValue={invoice.client_id ?? ""}>
                <option value="">No client</option>
                {(clients ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="issue_date">
                Date
              </label>
              <input id="issue_date" name="issue_date" type="date" className="input" defaultValue={invoice.issue_date} />
            </div>
            <div>
              <label className="label" htmlFor="due_date">
                Due
              </label>
              <input id="due_date" name="due_date" type="date" className="input" defaultValue={invoice.due_date} />
            </div>
            <div className="col-span-2">
              <label className="label" htmlFor="project_id">
                Project
              </label>
              <select id="project_id" name="project_id" className="input" defaultValue={invoice.project_id ?? ""}>
                <option value="">None</option>
                {(projects ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <InvoiceItems initial={invoice.items} />
          <div>
            <label className="label" htmlFor="notes">
              Note on the invoice
            </label>
            <textarea id="notes" name="notes" rows={2} className="input" defaultValue={invoice.notes} placeholder="e.g. Thank you for your business!" />
          </div>
          <div className="flex items-center justify-between">
            <Submit>Save</Submit>
          </div>
        </form>

        <article className="card space-y-8 p-8 print:border-0 print:p-0 lg:col-span-3">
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
          {!business?.payment_details && (
            <p className="no-print text-sm text-warn">
              Add your bank or payment details in{" "}
              <Link href="/app/settings" className="link">
                Settings
              </Link>{" "}
              so clients know how to pay.
            </p>
          )}
        </article>
      </div>

      {invoice.status === "draft" && (
        <form action={deleteInvoice} className="no-print text-right">
          <input type="hidden" name="id" value={invoice.id} />
          <ConfirmSubmit message="Delete this draft invoice?">Delete draft</ConfirmSubmit>
        </form>
      )}
    </div>
  );
}

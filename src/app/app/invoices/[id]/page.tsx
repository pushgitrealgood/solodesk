import Link from "next/link";
import { BackLink } from "@/components/BackLink";
import { InvoiceExtras } from "@/components/InvoiceExtras";
import { can } from "@/lib/plans";
import { SendPanel } from "@/components/SendPanel";
import { emailReady } from "@/lib/email";
import { baseUrlFor } from "@/lib/whitelabel";
import { sendInvoiceEmail } from "../../email-actions";
import { notFound } from "next/navigation";
import { InvoiceBadge } from "@/components/badges";
import { InvoiceDocument } from "@/components/InvoiceDocument";
import { InvoiceItems } from "@/components/InvoiceItems";
import { ConfirmSubmit, PrintButton, Submit } from "@/components/ui";
import { requireUser } from "@/lib/supabase/server";
import type { Business, Client, Invoice } from "@/lib/types";
import { deleteInvoice, saveInvoice, sendToClientPage, setInvoiceStatus } from "../../actions";

export default async function InvoicePage({ params, searchParams }: PageProps<"/app/invoices/[id]">) {
  const imported = (await searchParams).imported === "1";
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
  const { count: copies } = await supabase.from("invoices").select("id", { count: "exact", head: true }).eq("repeat_of", invoice.id);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center gap-3">
        <BackLink fallback={invoice.project_id ? `/app/projects/${invoice.project_id}?tab=invoices` : client ? `/app/clients/${client.id}/money` : "/app/invoices"}>← Back</BackLink>
        <h1 className="h1">Invoice {invoice.number}</h1>
        <InvoiceBadge status={invoice.status} dueDate={invoice.due_date} />
        <div className="ml-auto flex flex-wrap gap-2">
          <PrintButton />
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
      {imported && (
        <p className="no-print rounded-md border border-good/30 bg-good-soft p-3 text-sm">
          Here&apos;s your invoice from the generator, saved as a draft. Check it, then send it as a private link{invoice.client_id ? "" : " (pick the client first)"}: your client can open it, and you&apos;ll see when it&apos;s paid.
        </p>
      )}

      <SendPanel
        kind="invoice"
        draft={invoice.status === "draft"}
        sendToPage={sendToClientPage.bind(null, "invoices", invoice.id)}
        emailAction={sendInvoiceEmail.bind(null, invoice.id)}
        emailReady={emailReady()}
        emailOff={business?.email_on === false}
        clientName={client?.contact_name || client?.name || "the client"}
        clientEmail={client?.email ?? ""}
        portalOn={!!client?.pin_hash}
        link={`${await baseUrlFor(business)}/i/${invoice.share_token}`}
        emailedAt={invoice.emailed_at}
        viewedAt={invoice.viewed_at}
        viewCount={invoice.view_count}
      />

      <InvoiceExtras invoice={invoice} copies={copies ?? 0} today={today} canRepeat={can(business, "recurring")} canLate={can(business, "late_fees")} />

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

        <div className="lg:col-span-3">
          <InvoiceDocument invoice={invoice} business={business} client={client ?? null} />
          {!business?.payment_details && (
            <p className="no-print mt-2 text-sm text-warn">
              Add your bank or payment details in{" "}
              <Link href="/app/settings?tab=invoicing" className="link">
                Account → Invoices &amp; tax
              </Link>{" "}
              so clients know how to pay.
            </p>
          )}
        </div>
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

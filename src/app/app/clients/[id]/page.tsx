import Link from "next/link";
import { notFound } from "next/navigation";
import { ClientBadge, InvoiceBadge, ProjectBadge } from "@/components/badges";
import { ClientFields } from "@/components/ClientFields";
import { ConfirmSubmit, CopyButton, Submit } from "@/components/ui";
import { date, money, money0 } from "@/lib/format";
import { isLocked } from "@/lib/portal";
import { siteUrl } from "@/lib/site";
import { requireUser } from "@/lib/supabase/server";
import type { Client, Invoice, Project } from "@/lib/types";
import { createInvoice, createProject, deleteClient, setPortalPin, updateClient } from "../../actions";

export default async function ClientPage({ params }: PageProps<"/app/clients/[id]">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data: client } = await supabase.from("clients").select("*").eq("id", id).maybeSingle<Client>();
  if (!client) notFound();
  const [{ data: projects }, { data: invoices }, { data: income }] = await Promise.all([
    supabase.from("projects").select("*").eq("client_id", id).order("created_at", { ascending: false }).returns<Project[]>(),
    supabase.from("invoices").select("*").eq("client_id", id).order("issue_date", { ascending: false }).returns<Invoice[]>(),
    supabase.from("transactions").select("amount").eq("client_id", id).eq("kind", "income"),
  ]);
  const lifetime = (income ?? []).reduce((s, t) => s + Number(t.amount), 0);
  const owed = (invoices ?? []).filter((i) => i.status === "sent").reduce((s, i) => s + Number(i.total), 0);
  const portalUrl = `${await siteUrl()}/p/${client.portal_key}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/app/clients" className="text-sm text-muted hover:text-ink">
          ← Clients
        </Link>
        <h1 className="h1">{client.name}</h1>
        <ClientBadge status={client.status} />
        <div className="ml-auto flex gap-4 text-sm">
          <span>
            <span className="text-muted">Paid you</span> <strong>{money0(lifetime)}</strong>
          </span>
          {owed > 0 && (
            <span>
              <span className="text-muted">Owes</span> <strong className="text-warn">{money0(owed)}</strong>
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="h2">Projects</h2>
              <form action={createProject} className="flex gap-2">
                <input type="hidden" name="client_id" value={client.id} />
                <input name="name" required className="input py-1.5" placeholder="New project name" />
                <Submit className="btn py-1.5" pendingText="Adding…">
                  Add
                </Submit>
              </form>
            </div>
            {projects?.length ? (
              <ul className="divide-y divide-line">
                {projects.map((p) => (
                  <li key={p.id}>
                    <Link href={`/app/projects/${p.id}`} className="flex items-center gap-3 py-2.5 hover:text-brand">
                      <span className="font-medium">{p.name}</span>
                      {p.quote != null && <span className="text-sm text-muted">{money0(p.quote)}</span>}
                      <span className="ml-auto">
                        <ProjectBadge status={p.status} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No projects yet.</p>
            )}
          </section>

          <section className="card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="h2">Invoices</h2>
              <form action={createInvoice}>
                <input type="hidden" name="client_id" value={client.id} />
                <Submit className="btn-quiet py-1.5" pendingText="Creating…">
                  New invoice
                </Submit>
              </form>
            </div>
            {invoices?.length ? (
              <ul className="divide-y divide-line text-sm">
                {invoices.map((i) => (
                  <li key={i.id}>
                    <Link href={`/app/invoices/${i.id}`} className="flex items-center gap-3 py-2.5 hover:text-brand">
                      <span className="font-semibold">{i.number}</span>
                      <span className="text-muted">{date(i.issue_date)}</span>
                      <span className="ml-auto">{money(i.total)}</span>
                      <InvoiceBadge status={i.status} dueDate={i.due_date} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No invoices yet.</p>
            )}
          </section>

          <form action={updateClient} className="card space-y-4">
            <h2 className="h2">Details</h2>
            <input type="hidden" name="id" value={client.id} />
            <ClientFields client={client} />
            <div className="flex justify-between">
              <Submit>Save</Submit>
            </div>
          </form>
        </div>

        <div className="space-y-6">
          <section className="card space-y-3">
            <h2 className="h2">Client page</h2>
            <p className="text-sm text-muted">
              A private page where {client.contact_name || "your client"} can see their projects, tick off what you need from them, message you and see
              invoices. They open it with a PIN you choose.
            </p>
            {client.pin_hash ? (
              <>
                <p className="flex items-center gap-2 text-sm">
                  <span className="pill bg-good-soft text-good">On</span>
                  {isLocked(client) && <span className="pill bg-bad-soft text-bad">Locked after wrong PINs</span>}
                </p>
                <div className="flex gap-2">
                  <input readOnly value={portalUrl} className="input font-mono text-xs" aria-label="Client page link" />
                  <CopyButton text={portalUrl} />
                </div>
                <form action={setPortalPin} className="flex gap-2">
                  <input type="hidden" name="id" value={client.id} />
                  <input name="pin" inputMode="numeric" pattern="\d{4,8}" required className="input" placeholder="New PIN (4–8 digits)" aria-label="New PIN" />
                  <Submit className="btn-quiet">Change</Submit>
                </form>
                <div className="flex flex-wrap gap-2">
                  <form action={setPortalPin}>
                    <input type="hidden" name="id" value={client.id} />
                    <input type="hidden" name="action" value="new_link" />
                    <ConfirmSubmit className="btn-quiet py-1.5 text-xs" message="Make a new link? The old one stops working.">
                      New link
                    </ConfirmSubmit>
                  </form>
                  <form action={setPortalPin}>
                    <input type="hidden" name="id" value={client.id} />
                    <input type="hidden" name="action" value="off" />
                    <ConfirmSubmit className="btn-danger py-1.5 text-xs" message="Turn the client page off?">
                      Turn off
                    </ConfirmSubmit>
                  </form>
                </div>
              </>
            ) : (
              <form action={setPortalPin} className="flex gap-2">
                <input type="hidden" name="id" value={client.id} />
                <input name="pin" inputMode="numeric" pattern="\d{4,8}" required className="input" placeholder="Choose a PIN (4–8 digits)" aria-label="PIN" />
                <Submit className="btn">Turn on</Submit>
              </form>
            )}
          </section>

          {(client.email || client.phone) && (
            <section className="card space-y-1 text-sm">
              <h2 className="h2 mb-2">Contact</h2>
              {client.email && (
                <a href={`mailto:${client.email}`} className="link block">
                  {client.email}
                </a>
              )}
              {client.phone && (
                <a href={`tel:${client.phone.replace(/\s/g, "")}`} className="link block">
                  {client.phone}
                </a>
              )}
            </section>
          )}

          <form action={deleteClient} className="text-right">
            <input type="hidden" name="id" value={client.id} />
            <ConfirmSubmit message={`Delete ${client.name}? Their projects and invoices stay, without a client.`}>Delete client</ConfirmSubmit>
          </form>
        </div>
      </div>
    </div>
  );
}

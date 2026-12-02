import Link from "next/link";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { ClientBadge, InvoiceBadge, ProjectBadge } from "@/components/badges";
import { ClientFields } from "@/components/ClientFields";
import { Section, SectionPage } from "@/components/Section";
import { SortTable } from "@/components/SortTable";
import { Reveal } from "@/components/Reveal";
import { PROOF_STATUS } from "@/lib/proofs";
import { projectPrice } from "@/lib/pricing";
import { AutoSelect, ConfirmSubmit, CopyButton, Submit } from "@/components/ui";
import { date, hm, money, money0 } from "@/lib/format";
import { isLocked } from "@/lib/portal";
import { baseUrlFor } from "@/lib/whitelabel";
import { requireUser } from "@/lib/supabase/server";
import { forOptions, forValue } from "@/lib/forOptions";
import { CLIENT_SECTIONS, CLIENT_SLUG, CLIENT_TAB_BLOCKS } from "@/lib/sections";
import {
  PROJECT_STATUS,
  type Client,
  type Invoice,
  type Project,
  type ProjectStatus,
  type Proof,
  type Quote,
  type Task,
  type TimeEntry,
  type Transaction,
} from "@/lib/types";
import { ReceiptButton } from "@/components/Uploads";
import { AddTransaction } from "@/components/MoneyForms";
import {
  createInvoice,
  createProject,
  createQuote,
  deleteClient,
  setPortalPin,
  setTransactionFor,
  updateClient,
} from "../../actions";

const ORDER: ProjectStatus[] = ["active", "quoted", "enquiry", "on_hold", "done"];
const stageOptions = ORDER.map((s) => ({ value: s, label: PROJECT_STATUS[s] }));
const QUOTE_TONE = { draft: "bg-line text-muted", sent: "bg-warn-soft text-warn", accepted: "bg-good-soft text-good", declined: "bg-bad-soft text-bad" };
const QUOTE_LABEL = { draft: "Draft", sent: "Sent", accepted: "Accepted", declined: "Declined" };

/** One client, everything about them on one page: projects (with to-dos, requests and messages), invoices, their client page and details. */
export async function ClientView({ id, section }: { id: string; section: string }) {
  const { supabase, userId } = await requireUser();
  const { data: client } = await supabase.from("clients").select("*").eq("id", id).maybeSingle<Client>();
  if (!client) notFound();
  const { data: projects } = await supabase.from("projects").select("*").eq("client_id", id).returns<Project[]>();
  const projectIds = (projects ?? []).map((p) => p.id);
  const [{ data: tasks }, { data: invoices }, { data: txns }, { data: proofs }, { data: time }, { data: quotes }] = await Promise.all([
    supabase.from("tasks").select("*").in("project_id", projectIds).order("done").order("position").returns<Task[]>(),
    supabase.from("invoices").select("*").eq("client_id", id).order("issue_date", { ascending: false }).returns<Invoice[]>(),
    supabase.from("transactions").select("*").eq("client_id", id).order("date", { ascending: false }).returns<Transaction[]>(),
    supabase.from("proofs").select("*").in("project_id", projectIds).returns<Proof[]>(),
    supabase.from("time_entries").select("*").in("project_id", projectIds).returns<TimeEntry[]>(),
    supabase.from("quotes").select("*").eq("client_id", id).order("created_at", { ascending: false }).returns<Quote[]>(),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const sum = (kind: "income" | "expense", projectId?: string) =>
    (txns ?? []).filter((t) => t.kind === kind && (projectId === undefined || t.project_id === projectId)).reduce((s, t) => s + Number(t.amount), 0);
  const lifetime = sum("income");
  const costs = sum("expense");
  const owed = (invoices ?? []).filter((i) => i.status === "sent").reduce((s, i) => s + Number(i.total), 0);
  const unpaidCount = (invoices ?? []).filter((i) => i.status === "sent").length;
  const sorted = [...(projects ?? [])].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || (a.due ?? "9").localeCompare(b.due ?? "9"));
  const openCount = sorted.filter((p) => ["enquiry", "quoted", "active"].includes(p.status)).length;
  const forOpts = forOptions([client], sorted);
  const { data: biz } = await supabase.from("businesses").select("plan, plan_status, portal_domain, portal_domain_status").eq("owner_id", userId).maybeSingle();
  const portalUrl = `${await baseUrlFor(biz)}/p/${client.portal_key}`;

  const sentQuotes = (quotes ?? []).filter((q) => q.status === "sent").length;
  const quoteMeta = quotes?.length ? [sentQuotes && `${sentQuotes} awaiting reply`, `${(quotes ?? []).filter((q) => q.status === "accepted").length} accepted`].filter(Boolean).join(" · ") : "None yet";
  const blocks: Record<string, React.ReactNode> = {
    "c-projects": (
      <Section
        id="c-projects"
        title="Projects"
        meta={`${openCount} open · ${sorted.length - openCount} other`}
        actions={
          <Reveal label="+ New project" primary>
            <form action={createProject} className="flex flex-wrap gap-2">
              <input type="hidden" name="client_id" value={client.id} />
              <input name="name" required autoFocus className="input min-w-48 flex-1" placeholder="e.g. Logo and brand pack" aria-label="Project name" />
              <input name="quote" inputMode="decimal" className="input w-24 text-right" placeholder="£ price" aria-label="Price (£)" />
              <input name="due" type="date" className="input w-40" aria-label="Due" />
              <select name="status" defaultValue="active" className="input w-32" aria-label="Stage">
                {stageOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <Submit pendingText="Adding…">Add</Submit>
            </form>
          </Reveal>
        }
      >
        {sorted.length ? (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Stage</th>
                  <th className="hidden sm:table-cell">To-dos</th>
                  <th className="hidden md:table-cell">Approval</th>
                  <th className="hidden md:table-cell">Time</th>
                  <th>Due</th>
                  <th className="text-right">Price</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((p) => {
                  const ts = (tasks ?? []).filter((t) => t.project_id === p.id);
                  const theirs = ts.filter((t) => t.for_client && !t.done).length;
                  const latest = (proofs ?? []).filter((x) => x.project_id === p.id).sort((a, b) => b.version - a.version)[0];
                  const mins = (time ?? []).filter((x) => x.project_id === p.id).reduce((s, e) => s + e.minutes, 0);
                  const timing = (time ?? []).some((x) => x.project_id === p.id && x.running_since);
                  return (
                    <tr key={p.id} id={`p-${p.id}`}>
                      <td className="font-medium">
                        <Link href={`/app/projects/${p.id}`} className="hover:text-brand">
                          {p.name}
                        </Link>
                      </td>
                      <td>
                        <ProjectBadge status={p.status} />
                      </td>
                      <td className="hidden text-muted sm:table-cell">
                        {ts.length ? `${ts.filter((t) => t.done).length}/${ts.length}` : "—"}
                        {theirs > 0 && <span className="text-warn"> · {theirs} from them</span>}
                      </td>
                      <td className="hidden md:table-cell">{latest ? <Link href={`/app/projects/${p.id}?tab=proofs`} className={`pill ${PROOF_STATUS[latest.status].tone} hover:underline`}>v{latest.version} {PROOF_STATUS[latest.status].label.toLowerCase()}</Link> : <span className="text-muted">—</span>}</td>
                      <td className="hidden text-muted md:table-cell">{timing ? <span className="font-medium text-go">● timing</span> : mins ? `${hm(mins)} h` : "—"}</td>
                      <td className={p.due && p.due < today && p.status !== "done" ? "font-medium text-bad" : "text-muted"}>{p.due ? date(p.due) : "—"}</td>
                      <td className="text-right">{projectPrice(p, mins).amount != null ? money0(projectPrice(p, mins).amount) : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-muted">No projects yet.</p>
        )}
      </Section>
    ),
    "c-invoices": (
        <Section
          id="c-invoices"
          title="Invoices"
          meta={unpaidCount ? `${unpaidCount} unpaid (${money0(owed)})` : invoices?.some((i) => i.status === "paid") ? "All paid" : invoices?.length ? "Drafts only" : "None yet"}
          actions={
            <form action={createInvoice}>
              <input type="hidden" name="client_id" value={client.id} />
              <Submit className="btn-quiet py-1" pendingText="Creating…">
                + Invoice
              </Submit>
            </form>
          }
        >
            {invoices?.length ? (
              <SortTable
                columns={[{ label: "Number" }, { label: "Issued" }, { label: "Due / paid" }, { label: "Amount", right: true }, { label: "Status", right: true }]}
                initial={1}
                rows={invoices.map((i) => ({
                  key: i.id,
                  sort: [i.number, i.issue_date, (i.status === "paid" ? i.paid_date : i.due_date) ?? "", Number(i.total), i.status === "sent" && i.due_date < today ? 0 : i.status === "sent" ? 1 : i.status === "draft" ? 2 : 3],
                  cells: [
                    <Link key="n" href={`/app/invoices/${i.id}`} className="font-medium hover:text-brand">
                      {i.number}
                    </Link>,
                    <span key="i" className="text-muted">{date(i.issue_date)}</span>,
                    <span key="d" className="text-muted">{i.status === "paid" ? date(i.paid_date) : date(i.due_date)}</span>,
                    money(i.total),
                    <InvoiceBadge key="s" status={i.status} dueDate={i.due_date} />,
                  ],
                }))}
              />
            ) : (
              <p className="text-sm text-muted">No invoices yet.</p>
            )}
        </Section>
    ),
    "c-money": (
        <Section
          id="c-money"
          title="Money in & out"
          meta={`${money0(lifetime - costs)} profit from ${client.name}`}
          actions={
            <Reveal label="+ Add money in or out">
              <AddTransaction options={forOpts.filter((o) => o.value)} defaultFor={`c:${client.id}`} />
            </Reveal>
          }
        >
            {txns?.length ? (
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>What for</th>
                    <th className="hidden sm:table-cell">Project</th>
                    <th className="text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {txns.map((t) => (
                    <tr key={t.id}>
                      <td className="whitespace-nowrap text-muted">{date(t.date)}</td>
                      <td>
                        {t.description || t.category}
                        <span className="text-muted"> · {t.category}</span>{" "}
                        {!t.invoice_id && <ReceiptButton transactionId={t.id} userId={userId} path={t.receipt_path} />}
                      </td>
                      <td className="hidden py-1.5 sm:table-cell">
                        {t.invoice_id ? (
                          <span className="text-muted">{sorted.find((p) => p.id === t.project_id)?.name ?? "—"}</span>
                        ) : (
                          <AutoSelect label="Project" value={forValue(t)} options={forOpts} onSave={setTransactionFor.bind(null, t.id)} className="input w-44 py-1 text-xs" />
                        )}
                      </td>
                      <td className={`text-right font-medium whitespace-nowrap ${t.kind === "income" ? "text-good" : ""}`}>
                        {t.kind === "income" ? "+" : "−"}
                        {money(t.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={2}>Profit from {client.name}</td>
                    <td className="hidden sm:table-cell" />
                    <td className="text-right whitespace-nowrap">{money(lifetime - costs)}</td>
                  </tr>
                </tfoot>
              </table>
            ) : (
              <p className="text-sm text-muted">Nothing yet. Paid invoices land here, and you can log costs for this client or one of their projects.</p>
            )}
        </Section>
    ),
    "c-portal": (
        <Section id="c-portal" title="Client page" meta={client.pin_hash ? (isLocked(client) ? "On · locked after wrong PINs" : "On") : "Off"}>
          <div className="max-w-xl space-y-2.5 text-sm">
              <p className="text-muted">
                A private page where {client.contact_name || "they"} can follow progress, tick off what you need, message you and see invoices. Opened with a
                PIN.
              </p>
              {client.pin_hash ? (
                <>
                  {isLocked(client) && <p className="pill bg-bad-soft text-bad">Locked after wrong PINs</p>}
                  <div className="flex gap-1.5">
                    <input readOnly value={portalUrl} className="input font-mono text-xs" aria-label="Client page link" />
                    <CopyButton text={portalUrl} />
                  </div>
                  <form action={setPortalPin} className="flex gap-1.5">
                    <input type="hidden" name="id" value={client.id} />
                    <input name="pin" inputMode="numeric" pattern="\d{4,8}" required className="input" placeholder="New PIN" aria-label="New PIN (4–8 digits)" />
                    <Submit className="btn-quiet">Change</Submit>
                  </form>
                  <div className="flex gap-1">
                    <form action={setPortalPin}>
                      <input type="hidden" name="id" value={client.id} />
                      <input type="hidden" name="action" value="new_link" />
                      <ConfirmSubmit className="btn-quiet px-2 py-1 text-xs" message="Make a new link? The old one stops working.">
                        New link
                      </ConfirmSubmit>
                    </form>
                    <form action={setPortalPin}>
                      <input type="hidden" name="id" value={client.id} />
                      <input type="hidden" name="action" value="off" />
                      <ConfirmSubmit className="btn-danger px-2 py-1 text-xs" message="Turn the client page off?">
                        Turn off
                      </ConfirmSubmit>
                    </form>
                  </div>
                </>
              ) : (
                <form action={setPortalPin} className="flex gap-1.5">
                  <input type="hidden" name="id" value={client.id} />
                  <input name="pin" inputMode="numeric" pattern="\d{4,8}" required className="input" placeholder="Choose a PIN" aria-label="PIN (4–8 digits)" />
                  <Submit className="btn">Turn on</Submit>
                </form>
              )}
          </div>
        </Section>
    ),
    "c-details": (
        <Section id="c-details" title="Details" meta={[client.contact_name, client.email, client.phone].filter(Boolean).join(" · ") || "Contact, address and notes"} defaultOpen={false}>
          <form action={updateClient} className="max-w-xl space-y-3">
              <input type="hidden" name="id" value={client.id} />
              <ClientFields client={client} compact />
              <Submit className="btn-quiet">Save details</Submit>
          </form>
          <form action={deleteClient} className="border-t border-line pt-4">
            <input type="hidden" name="id" value={client.id} />
            <ConfirmSubmit className="btn-danger -ml-2.5 text-xs" message={`Delete ${client.name}? Their projects go too; invoices stay, without a client.`}>
              Delete client
            </ConfirmSubmit>
          </form>
        </Section>
    ),
    "c-quotes": (
        <Section
          id="c-quotes"
          title="Quotes"
          meta={quoteMeta}
          actions={
            <form action={createQuote}>
              <input type="hidden" name="client_id" value={client.id} />
              <Submit className="btn-quiet py-1" pendingText="Creating…">
                + Quote
              </Submit>
            </form>
          }
        >
          {quotes?.length ? (
            <table className="tbl">
              <thead>
                <tr>
                  <th>Number</th>
                  <th>For</th>
                  <th className="hidden sm:table-cell">Date</th>
                  <th className="text-right">Total</th>
                  <th className="text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((q) => (
                  <tr key={q.id}>
                    <td className="font-medium">
                      <Link href={`/app/quotes/${q.id}`} className="hover:text-brand">
                        {q.number}
                      </Link>
                    </td>
                    <td>{q.title}</td>
                    <td className="hidden text-muted sm:table-cell">{date(q.created_at)}</td>
                    <td className="text-right">{money(q.total)}</td>
                    <td className="text-right">
                      <span className={`pill ${QUOTE_TONE[q.status]}`}>{QUOTE_LABEL[q.status]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-muted">No quotes yet. Send one to their client page and they can accept it there: the project starts and any deposit invoice goes out.</p>
          )}
        </Section>
    ),
  };
  const current = CLIENT_SECTIONS.some((d) => d.id === section) ? section : "c-projects";

  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="h1">{client.name}</h1>
          <ClientBadge status={client.status} />
          <p className="flex flex-wrap gap-x-3 text-sm text-muted">
            {client.contact_name && <span>{client.contact_name}</span>}
            {client.email && (
              <a href={`mailto:${client.email}`} className="hover:text-brand">
                {client.email}
              </a>
            )}
            {client.phone && (
              <a href={`tel:${client.phone.replace(/\s/g, "")}`} className="hover:text-brand">
                {client.phone}
              </a>
            )}
          </p>
        </div>
        <div className="stats">
          <Stat label="Paid you" value={money0(lifetime)} />
          <Stat label="Unpaid" value={money0(owed)} tone={owed > 0 ? "text-warn" : ""} />
          <Stat label="Costs" value={money0(costs)} />
          <Stat label="Open projects" value={String(openCount)} />
          <Stat label="Client page" value={client.pin_hash ? "On" : "Off"} tone={client.pin_hash ? "text-good" : "text-muted"} />
        </div>
      </header>

      <nav className="tabs" aria-label={client.name}>
        {CLIENT_SECTIONS.map((d) => (
          <Link
            key={d.id}
            href={`/app/clients/${client.id}${CLIENT_SLUG[d.id] ? `/${CLIENT_SLUG[d.id]}` : ""}`}
            aria-current={d.id === current ? "page" : undefined}
          >
            {d.label}
          </Link>
        ))}
      </nav>
      {CLIENT_TAB_BLOCKS[current].length === 1 ? (
        <SectionPage hideTitle>{blocks[current]}</SectionPage>
      ) : (
        <div className="space-y-8">
          <SectionPage sub>
            {CLIENT_TAB_BLOCKS[current].map((b) => (
              <Fragment key={b}>{blocks[b]}</Fragment>
            ))}
          </SectionPage>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, tone = "" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="stat">
      <p className="stat-label">{label}</p>
      <p className={`stat-value text-xl ${tone}`}>{value}</p>
    </div>
  );
}

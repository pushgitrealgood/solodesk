import Link from "next/link";
import { notFound } from "next/navigation";
import { ClientBadge, InvoiceBadge, ProjectBadge } from "@/components/badges";
import { ClientFields } from "@/components/ClientFields";
import { ActionButton, AutoCheck, AutoSelect, ConfirmSubmit, CopyButton, Submit } from "@/components/ui";
import { date, money, money0, relDays } from "@/lib/format";
import { isLocked } from "@/lib/portal";
import { siteUrl } from "@/lib/site";
import { requireUser } from "@/lib/supabase/server";
import { forOptions, forValue } from "@/lib/forOptions";
import { PROJECT_STATUS, type Client, type Invoice, type Message, type Project, type ProjectStatus, type Task, type Transaction } from "@/lib/types";
import { AddTransaction } from "@/components/MoneyForms";
import {
  addTask,
  createInvoice,
  createProject,
  deleteClient,
  deleteProject,
  deleteTask,
  postMessage,
  setPortalPin,
  setProjectStatus,
  setTransactionFor,
  toggleTask,
  updateClient,
  updateProject,
} from "../../actions";

const ORDER: ProjectStatus[] = ["active", "quoted", "enquiry", "on_hold", "done"];
const stageOptions = ORDER.map((s) => ({ value: s, label: PROJECT_STATUS[s] }));

/** One client, everything about them on one page: projects (with to-dos, requests and messages), invoices, their client page and details. */
export default async function ClientPage({ params }: PageProps<"/app/clients/[id]">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data: client } = await supabase.from("clients").select("*").eq("id", id).maybeSingle<Client>();
  if (!client) notFound();
  const { data: projects } = await supabase.from("projects").select("*").eq("client_id", id).returns<Project[]>();
  const projectIds = (projects ?? []).map((p) => p.id);
  const [{ data: tasks }, { data: messages }, { data: invoices }, { data: txns }] = await Promise.all([
    supabase.from("tasks").select("*").in("project_id", projectIds).order("done").order("position").returns<Task[]>(),
    supabase.from("messages").select("*").in("project_id", projectIds).order("created_at").returns<Message[]>(),
    supabase.from("invoices").select("*").eq("client_id", id).order("issue_date", { ascending: false }).returns<Invoice[]>(),
    supabase.from("transactions").select("*").eq("client_id", id).order("date", { ascending: false }).returns<Transaction[]>(),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const sum = (kind: "income" | "expense", projectId?: string) =>
    (txns ?? []).filter((t) => t.kind === kind && (projectId === undefined || t.project_id === projectId)).reduce((s, t) => s + Number(t.amount), 0);
  const lifetime = sum("income");
  const costs = sum("expense");
  const owed = (invoices ?? []).filter((i) => i.status === "sent").reduce((s, i) => s + Number(i.total), 0);
  const sorted = [...(projects ?? [])].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || (a.due ?? "9").localeCompare(b.due ?? "9"));
  const openCount = sorted.filter((p) => ["enquiry", "quoted", "active"].includes(p.status)).length;
  const forOpts = forOptions([client], sorted);
  const portalUrl = `${await siteUrl()}/p/${client.portal_key}`;

  return (
    <div className="space-y-8">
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
          <form action={createInvoice} className="ml-auto">
            <input type="hidden" name="client_id" value={client.id} />
            <Submit className="btn-quiet" pendingText="Creating…">
              + Invoice
            </Submit>
          </form>
        </div>
        <div className="stats">
          <Stat label="Paid you" value={money0(lifetime)} />
          <Stat label="Unpaid" value={money0(owed)} tone={owed > 0 ? "text-warn" : ""} />
          <Stat label="Costs" value={money0(costs)} />
          <Stat label="Open projects" value={String(openCount)} />
          <Stat label="Client page" value={client.pin_hash ? "On" : "Off"} tone={client.pin_hash ? "text-good" : "text-muted"} />
        </div>
      </header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-10">
          {/* ───── projects ───── */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold">Projects</h2>
            <form action={createProject} className="flex flex-wrap gap-2 rounded-md border border-line bg-paper p-3">
              <input type="hidden" name="client_id" value={client.id} />
              <input name="name" required className="input min-w-48 flex-1" placeholder="New project, e.g. Logo and brand pack" aria-label="Project name" />
              <input name="quote" inputMode="decimal" className="input w-24 text-right" placeholder="£ price" aria-label="Price (£)" />
              <input name="due" type="date" className="input w-36" aria-label="Due" />
              <select name="status" defaultValue="active" className="input w-32" aria-label="Stage">
                {stageOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <Submit pendingText="Adding…">Add</Submit>
            </form>
            {sorted.length ? (
              <div className="divide-y divide-line border-y border-line">
                {sorted.map((p) => (
                  <ProjectBlock
                    key={p.id}
                    project={p}
                    client={client}
                    tasks={(tasks ?? []).filter((t) => t.project_id === p.id)}
                    messages={(messages ?? []).filter((m) => m.project_id === p.id)}
                    costs={sum("expense", p.id)}
                    today={today}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">No projects yet.</p>
            )}
          </section>

          {/* ───── invoices ───── */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold">Invoices</h2>
            {invoices?.length ? (
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Number</th>
                    <th>Issued</th>
                    <th>Due / paid</th>
                    <th className="text-right">Amount</th>
                    <th className="text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((i) => (
                    <tr key={i.id}>
                      <td className="font-medium">
                        <Link href={`/app/invoices/${i.id}`} className="hover:text-brand">
                          {i.number}
                        </Link>
                      </td>
                      <td className="text-muted">{date(i.issue_date)}</td>
                      <td className="text-muted">{i.status === "paid" ? date(i.paid_date) : date(i.due_date)}</td>
                      <td className="text-right">{money(i.total)}</td>
                      <td className="text-right">
                        <InvoiceBadge status={i.status} dueDate={i.due_date} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-sm text-muted">No invoices yet.</p>
            )}
          </section>

          {/* ───── money ───── */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold">Money in &amp; out</h2>
            <AddTransaction options={forOpts.filter((o) => o.value)} defaultFor={`c:${client.id}`} />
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
                        <span className="text-muted"> · {t.category}</span>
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
          </section>
        </div>

        {/* ───── side: client page + details ───── */}
        <aside className="space-y-8 text-sm">
          <section className="space-y-2.5">
            <h2 className="h2">Client page</h2>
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
          </section>

          <form action={updateClient} className="space-y-3 border-t border-line pt-6">
            <h2 className="h2">Details</h2>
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
        </aside>
      </div>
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

/** A project as an expandable row: open ones start open. */
function ProjectBlock({ project: p, client, tasks, messages, costs, today }: { project: Project; client: Client; tasks: Task[]; messages: Message[]; costs: number; today: string }) {
  const mine = tasks.filter((t) => !t.for_client);
  const theirs = tasks.filter((t) => t.for_client);
  const done = tasks.filter((t) => t.done).length;
  const open = ["enquiry", "quoted", "active"].includes(p.status);
  const overdue = p.due && p.due < today && p.status !== "done";

  return (
    <details id={`p-${p.id}`} open={open} className="group/p scroll-mt-6">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 py-3 [&::-webkit-details-marker]:hidden">
        <span className="text-muted transition group-open/p:rotate-90">›</span>
        <span className="font-semibold">{p.name}</span>
        <ProjectBadge status={p.status} />
        <span className="ml-auto flex items-center gap-4 text-sm text-muted tabular-nums">
          {tasks.length > 0 && (
            <span>
              {done}/{tasks.length} done
            </span>
          )}
          {p.due && <span className={overdue ? "font-medium text-bad" : ""}>due {date(p.due)}</span>}
          {costs > 0 && <span title="Money out logged against this project">costs {money0(costs)}</span>}
          {p.quote != null && <span className="text-ink">{money0(p.quote)}</span>}
        </span>
      </summary>

      <div className="space-y-5 pb-5 pl-5">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="mb-1 text-xs font-semibold text-muted">Your to-dos</h3>
            <TaskList tasks={mine} today={today} empty="Nothing on your list." />
            <form action={addTask} className="mt-1.5 flex flex-wrap gap-1.5">
              <input type="hidden" name="project_id" value={p.id} />
              <input name="title" required className="input min-w-40 flex-1 basis-full py-1 sm:basis-auto" placeholder="Add a to-do" aria-label="New to-do" />
              <input name="due" type="date" className="input w-32 py-1 text-xs" aria-label="Due date" />
              <label className="flex shrink-0 cursor-pointer items-center gap-1 text-xs text-muted" title="Private: not shown on the client page">
                <input type="checkbox" name="private" className="accent-brand" /> Private
              </label>
              <Submit className="btn-quiet px-2.5 py-1" pendingText="…">
                Add
              </Submit>
            </form>
          </div>
          <div>
            <h3 className="mb-1 text-xs font-semibold text-muted">Waiting on {client.contact_name || client.name}</h3>
            <TaskList tasks={theirs} today={today} empty="Nothing needed from them." />
            <form action={addTask} className="mt-1.5 flex gap-1.5">
              <input type="hidden" name="project_id" value={p.id} />
              <input type="hidden" name="for_client" value="on" />
              <input name="title" required className="input py-1" placeholder="e.g. Send the logo files" aria-label="New request for the client" />
              <Submit className="btn-quiet px-2.5 py-1" pendingText="…">
                Ask
              </Submit>
            </form>
          </div>
        </div>

        <div>
          <h3 className="mb-1.5 text-xs font-semibold text-muted">Messages{p.shared && client.pin_hash ? " · shown on their client page" : ""}</h3>
          {messages.length > 0 && (
            <ul className="mb-2 space-y-2">
              {messages.map((m) => (
                <li key={m.id} className={`border-l-2 pl-3 text-sm ${m.from_client ? "border-brand" : "border-line"}`}>
                  <p className="text-xs text-muted">
                    <span className="font-medium text-ink">{m.author || (m.from_client ? "Client" : "You")}</span> · {date(m.created_at)}
                  </p>
                  <p className="whitespace-pre-wrap">{m.body}</p>
                </li>
              ))}
            </ul>
          )}
          <form action={postMessage} className="flex gap-1.5">
            <input type="hidden" name="project_id" value={p.id} />
            <textarea name="body" required rows={1} className="input min-h-8 py-1" placeholder="Write a message" aria-label="Message" />
            <Submit className="btn-quiet px-2.5 py-1" pendingText="…">
              Send
            </Submit>
          </form>
        </div>

        <details className="text-sm">
          <summary className="cursor-pointer text-muted hover:text-ink">Edit project</summary>
          <form action={updateProject} className="mt-2 grid gap-2 sm:grid-cols-4">
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="client_id" value={client.id} />
            <label className="sm:col-span-2">
              <span className="label">Name</span>
              <input name="name" required className="input" defaultValue={p.name} />
            </label>
            <label>
              <span className="label">Price (£)</span>
              <input name="quote" inputMode="decimal" className="input" defaultValue={p.quote ?? ""} />
            </label>
            <label>
              <span className="label">Due</span>
              <input name="due" type="date" className="input" defaultValue={p.due ?? ""} />
            </label>
            <label className="sm:col-span-4">
              <span className="label">Notes (just for you)</span>
              <textarea name="notes" rows={2} className="input" defaultValue={p.notes} />
            </label>
            <input type="hidden" name="status" value={p.status} />
            <label className="flex items-center gap-2 sm:col-span-2">
              <input type="checkbox" name="shared" defaultChecked={p.shared} className="accent-brand" /> Show on the client page
            </label>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Submit className="btn-quiet">Save</Submit>
            </div>
          </form>
        </details>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Stage</span>
          <AutoSelect label="Stage" value={p.status} options={stageOptions} onSave={setProjectStatus.bind(null, p.id)} className="input w-36 py-1" />
          <form action={createInvoice}>
            <input type="hidden" name="project_id" value={p.id} />
            <input type="hidden" name="client_id" value={client.id} />
            <Submit className="btn-quiet py-1" pendingText="Creating…">
              Invoice this project
            </Submit>
          </form>
          <form action={deleteProject} className="ml-auto">
            <input type="hidden" name="id" value={p.id} />
            <ConfirmSubmit className="btn-danger py-1 text-xs" message={`Delete ${p.name}, its to-dos and messages?`}>
              Delete
            </ConfirmSubmit>
          </form>
        </div>
      </div>
    </details>
  );
}

function TaskList({ tasks, today, empty }: { tasks: Task[]; today: string; empty: string }) {
  if (!tasks.length) return <p className="py-1 text-sm text-muted">{empty}</p>;
  return (
    <ul>
      {tasks.map((t) => (
        <li key={t.id} className="group flex items-center gap-2.5 py-1">
          <AutoCheck checked={t.done} label={t.title} onSave={toggleTask.bind(null, t.id)} />
          <span className={`flex-1 text-sm ${t.done ? "text-muted line-through" : ""}`}>
            {t.title}
            {!t.visible_to_client && <span className="ml-1.5 pill bg-paper text-muted ring-1 ring-line">private</span>}
          </span>
          {t.due && !t.done && <span className={`text-xs ${t.due < today ? "font-medium text-bad" : "text-muted"}`}>{relDays(t.due)}</span>}
          <span className="opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
            <ActionButton action={deleteTask.bind(null, t.id)} className="btn-danger px-1.5 py-0 text-xs">
              ✕
            </ActionButton>
          </span>
        </li>
      ))}
    </ul>
  );
}

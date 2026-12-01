import Link from "next/link";
import { notFound } from "next/navigation";
import { InvoiceBadge, ProjectBadge } from "@/components/badges";
import { SortTable } from "@/components/SortTable";
import { InvoiceMenu } from "@/components/InvoiceMenu";
import { PinButton } from "@/components/PinButton";
import { Reveal } from "@/components/Reveal";
import { ActionButton, AutoCheck, AutoSelect, ConfirmSubmit, Submit } from "@/components/ui";
import { date, hm, money, money0, relDays } from "@/lib/format";
import { requireUser } from "@/lib/supabase/server";
import { PROJECT_STATUS, type Client, type Invoice, type Project, type ProjectStatus, type Proof, type Task, type TimeEntry } from "@/lib/types";
import { TimePanel } from "../../clients/[id]/ProjectExtras";
import { ProjectProofs } from "./ProjectProofs";
import { addTask, deleteProject, deleteTask, setProjectStatus, toggleTask, updateProject } from "../../actions";

const ORDER: ProjectStatus[] = ["active", "quoted", "enquiry", "on_hold", "done"];
const stageOptions = ORDER.map((s) => ({ value: s, label: PROJECT_STATUS[s] }));
const TABS = [
  { id: "todos", label: "To-dos" },
  { id: "proofs", label: "Approvals" },
  { id: "time", label: "Time" },
  { id: "invoices", label: "Invoices" },
  { id: "settings", label: "Settings" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export const metadata = { title: "Project" };

/** One project, one thing at a time: to-dos, approvals, time, settings. */
export default async function ProjectPage({ params, searchParams }: PageProps<"/app/projects/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const tab: Tab = TABS.some((t) => t.id === sp.tab) ? (sp.tab as Tab) : "todos";
  const { supabase } = await requireUser();
  const { data: p } = await supabase.from("projects").select("*").eq("id", id).maybeSingle<Project>();
  if (!p) notFound();
  const [{ data: client }, { data: tasks }, { data: proofs }, { data: time }, { data: invoices }, { data: costs }] = await Promise.all([
    p.client_id ? supabase.from("clients").select("*").eq("id", p.client_id).maybeSingle<Client>() : Promise.resolve({ data: null }),
    supabase.from("tasks").select("*").eq("project_id", id).order("done").order("position").returns<Task[]>(),
    supabase.from("proofs").select("*").eq("project_id", id).returns<Proof[]>(),
    supabase.from("time_entries").select("*").eq("project_id", id).returns<TimeEntry[]>(),
    supabase.from("invoices").select("id, number, total, status, issue_date, due_date, paid_date").eq("project_id", id).returns<Invoice[]>(),
    supabase.from("transactions").select("amount").eq("project_id", id).eq("kind", "expense"),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const { data: biz } = await supabase.from("businesses").select("prefs").maybeSingle();
  const pinned: string[] = (biz?.prefs as { pinned?: string[] } | null)?.pinned ?? [];
  const all = tasks ?? [];
  const mine = all.filter((t) => !t.for_client);
  const theirs = all.filter((t) => t.for_client);
  const minutes = (time ?? []).reduce((s, e) => s + e.minutes, 0);
  const invoiced = (invoices ?? []).reduce((s, i) => s + Number(i.total), 0);
  const spent = (costs ?? []).reduce((s, t) => s + Number(t.amount), 0);
  const waiting = (proofs ?? []).filter((x) => x.status === "waiting").length;
  const who = client?.contact_name || client?.name || "the client";
  const counts: Record<Tab, string> = {
    todos: `${mine.filter((t) => !t.done).length + theirs.filter((t) => !t.done).length}`,
    proofs: waiting ? `${waiting} waiting` : `${proofs?.length ?? 0}`,
    time: `${hm(minutes)} h`,
    invoices: invoices?.length ? `${invoices.length}` : "",
    settings: "",
  };

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <p className="text-sm text-muted">
          {client ? (
            <Link href={`/app/clients/${client.id}`} className="hover:text-ink">
              ← {client.name}
            </Link>
          ) : (
            <Link href="/app" className="hover:text-ink">
              ← Home
            </Link>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="h1">{p.name}</h1>
          <ProjectBadge status={p.status} />
          <div className="ml-auto flex flex-wrap gap-2">
            <PinButton projectId={p.id} pinned={pinned.includes(p.id)} />
            <AutoSelect label="Stage" value={p.status} options={stageOptions} onSave={setProjectStatus.bind(null, p.id)} className="input w-36 py-1" />
            <InvoiceMenu
              projectId={p.id}
              clientId={p.client_id}
              price={p.quote != null ? Number(p.quote) : null}
              openMinutes={(time ?? []).filter((e) => !e.invoice_id && !e.running_since).reduce((s, e) => s + e.minutes, 0)}
              rate={p.hourly_rate != null ? Number(p.hourly_rate) : null}
            />
          </div>
        </div>
        <div className="stats">
          <Stat label="Price" value={p.quote != null ? money0(p.quote) : "—"} />
          <Stat label="Invoiced" value={money0(invoiced)} />
          <Stat label="Costs" value={money0(spent)} />
          <Stat label="Time" value={`${hm(minutes)} h`} />
          <Stat label="Due" value={p.due ? date(p.due) : "—"} tone={p.due && p.due < today && p.status !== "done" ? "text-bad" : ""} />
        </div>
        <nav className="tabs" aria-label="Project">
          {TABS.map((t) => (
            <Link
              key={t.id}
              href={t.id === "todos" ? `/app/projects/${p.id}` : `/app/projects/${p.id}?tab=${t.id}`}
              aria-current={tab === t.id ? "page" : undefined}
            >
              {t.label}
              {counts[t.id] && <span className="ml-1.5 text-xs font-normal text-muted">{counts[t.id]}</span>}
            </Link>
          ))}
        </nav>
      </header>

      {tab === "todos" && (
        <div className="grid gap-8 md:grid-cols-2">
          <div className="space-y-2">
            <h2 className="h2">Your to-dos</h2>
            <TaskList tasks={mine} today={today} empty="Nothing on your list." />
            <Reveal label="+ Add a to-do">
              <form action={addTask} className="space-y-2">
                <input type="hidden" name="project_id" value={p.id} />
                <input name="title" required autoFocus className="input" placeholder="e.g. Three logo routes" aria-label="To-do" />
                <div className="flex flex-wrap items-center gap-2">
                  <input name="due" type="date" className="input w-40" aria-label="Due date" />
                  <label className="flex items-center gap-1.5 text-sm text-muted">
                    <input type="checkbox" name="private" className="accent-brand" /> Private (not on their page)
                  </label>
                  <Submit className="btn ml-auto" pendingText="Adding…">
                    Add
                  </Submit>
                </div>
              </form>
            </Reveal>
          </div>
          <div className="space-y-2">
            <h2 className="h2">Waiting on {who}</h2>
            <p className="text-xs text-muted">They can tick these off on their client page.</p>
            <TaskList tasks={theirs} today={today} empty="Nothing needed from them." />
            <Reveal label={`+ Ask ${who} for something`}>
              <form action={addTask} className="space-y-2">
                <input type="hidden" name="project_id" value={p.id} />
                <input type="hidden" name="for_client" value="on" />
                <input name="title" required autoFocus className="input" placeholder="e.g. Send your current logo files" aria-label="Request" />
                <div className="flex gap-2">
                  <input name="due" type="date" className="input w-40" aria-label="Due date" />
                  <Submit className="btn ml-auto" pendingText="Adding…">
                    Ask
                  </Submit>
                </div>
              </form>
            </Reveal>
          </div>
        </div>
      )}

      {tab === "proofs" && <ProjectProofs project={p} v={typeof sp.v === "string" ? sp.v : undefined} />}

      {tab === "time" && <TimePanel project={p} entries={time ?? []} />}

      {tab === "invoices" && (
        <div className="max-w-3xl space-y-3">
          {invoices?.length ? (
            <SortTable
              columns={[{ label: "Number" }, { label: "Issued" }, { label: "Due / paid" }, { label: "Amount", right: true }, { label: "Status", right: true }]}
              initial={1}
              rows={invoices.map((i) => ({
                key: i.id,
                sort: [i.number, i.issue_date, (i.status === "paid" ? i.paid_date : i.due_date) ?? "", Number(i.total), i.status],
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
            <p className="text-sm text-muted">No invoices for this project yet. Use Create invoice at the top.</p>
          )}
          {(invoices?.length ?? 0) > 0 && (
            <p className="text-sm text-muted">
              Invoiced {money(invoiced)}
              {p.quote != null && ` of ${money(p.quote)} agreed`} · paid {money((invoices ?? []).filter((i) => i.status === "paid").reduce((s, i) => s + Number(i.total), 0))}
            </p>
          )}
        </div>
      )}

      {tab === "settings" && (
        <div className="max-w-2xl space-y-8">
          <form action={updateProject} className="grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="client_id" value={p.client_id ?? ""} />
            <input type="hidden" name="status" value={p.status} />
            <label className="sm:col-span-2">
              <span className="label">Name</span>
              <input name="name" required className="input" defaultValue={p.name} />
            </label>
            <label>
              <span className="label">Price (£)</span>
              <input name="quote" inputMode="decimal" className="input" defaultValue={p.quote ?? ""} />
            </label>
            <label>
              <span className="label">Hourly rate (£)</span>
              <input name="hourly_rate" inputMode="decimal" className="input" defaultValue={p.hourly_rate ?? ""} />
            </label>
            <label>
              <span className="label">Due</span>
              <input name="due" type="date" className="input" defaultValue={p.due ?? ""} />
            </label>
            <label className="flex items-end gap-2 pb-2 text-sm">
              <input type="checkbox" name="shared" defaultChecked={p.shared} className="accent-brand" /> Show on the client page
            </label>
            <label className="sm:col-span-2">
              <span className="label">Notes (just for you)</span>
              <textarea name="notes" rows={4} className="input" defaultValue={p.notes} />
            </label>
            <div>
              <Submit>Save</Submit>
            </div>
          </form>
          <form action={deleteProject} className="border-t border-line pt-4">
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="client_id" value={p.client_id ?? ""} />
            <ConfirmSubmit className="btn-danger -ml-2.5" message={`Delete ${p.name}, its to-dos, approvals and time?`}>
              Delete project
            </ConfirmSubmit>
          </form>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, tone = "" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="stat">
      <p className="stat-label">{label}</p>
      <p className={`stat-value text-lg ${tone}`}>{value}</p>
    </div>
  );
}

function TaskList({ tasks, today, empty }: { tasks: Task[]; today: string; empty: string }) {
  if (!tasks.length) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="divide-y divide-line border-y border-line">
      {tasks.map((t) => (
        <li key={t.id} className="group flex items-center gap-2.5 py-1.5">
          <AutoCheck checked={t.done} label={t.title} onSave={toggleTask.bind(null, t.id)} />
          <span className={`flex-1 text-sm ${t.done ? "text-muted line-through" : ""}`}>
            {t.title}
            {!t.visible_to_client && <span className="pill ml-1.5 bg-paper text-muted ring-1 ring-line">private</span>}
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

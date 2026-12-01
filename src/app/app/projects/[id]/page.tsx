import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectBadge } from "@/components/badges";
import { InvoiceMenu } from "@/components/InvoiceMenu";
import { Reveal } from "@/components/Reveal";
import { ActionButton, AutoCheck, AutoSelect, ConfirmSubmit, Submit } from "@/components/ui";
import { date, hm, money, money0, relDays } from "@/lib/format";
import { requireUser } from "@/lib/supabase/server";
import { ProjectTimeline } from "@/components/ProjectTimeline";
import { projectEvents } from "@/lib/timeline";
import { PROJECT_STATUS, type Client, type Invoice, type Message, type Project, type ProjectStatus, type Proof, type Quote, type Task, type TimeEntry } from "@/lib/types";
import { TimePanel } from "../../clients/[id]/ProjectExtras";
import { ProjectProofs } from "./ProjectProofs";
import { addTask, deleteProject, deleteTask, postMessage, setProjectStatus, toggleTask, updateProject } from "../../actions";

const ORDER: ProjectStatus[] = ["active", "quoted", "enquiry", "on_hold", "done"];
const stageOptions = ORDER.map((s) => ({ value: s, label: PROJECT_STATUS[s] }));
const TABS = [
  { id: "todos", label: "To-dos" },
  { id: "proofs", label: "Proofs" },
  { id: "time", label: "Time" },
  { id: "messages", label: "Messages" },
  { id: "settings", label: "Settings" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export const metadata = { title: "Project" };

/** One project, one thing at a time: to-dos, proofs, time, messages, settings. */
export default async function ProjectPage({ params, searchParams }: PageProps<"/app/projects/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const tab: Tab = TABS.some((t) => t.id === sp.tab) ? (sp.tab as Tab) : "todos";
  const { supabase } = await requireUser();
  const { data: p } = await supabase.from("projects").select("*").eq("id", id).maybeSingle<Project>();
  if (!p) notFound();
  const [{ data: client }, { data: tasks }, { data: messages }, { data: proofs }, { data: time }, { data: invoices }, { data: costs }, { data: quotes }] = await Promise.all([
    p.client_id ? supabase.from("clients").select("*").eq("id", p.client_id).maybeSingle<Client>() : Promise.resolve({ data: null }),
    supabase.from("tasks").select("*").eq("project_id", id).order("done").order("position").returns<Task[]>(),
    supabase.from("messages").select("*").eq("project_id", id).order("created_at").returns<Message[]>(),
    supabase.from("proofs").select("*").eq("project_id", id).returns<Proof[]>(),
    supabase.from("time_entries").select("*").eq("project_id", id).returns<TimeEntry[]>(),
    supabase.from("invoices").select("id, number, total, status, issue_date, due_date, paid_date").eq("project_id", id).returns<Invoice[]>(),
    supabase.from("transactions").select("amount").eq("project_id", id).eq("kind", "expense"),
    supabase.from("quotes").select("number, status, responded_at").eq("project_id", id).returns<Quote[]>(),
  ]);
  const today = new Date().toISOString().slice(0, 10);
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
    messages: `${messages?.length ?? 0}`,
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
        <ProjectTimeline
          start={p.created_at.slice(0, 10)}
          due={p.due}
          today={today}
          events={projectEvents({ tasks: all, proofs: proofs ?? [], invoices: invoices ?? [], quotes: quotes ?? [] })}
        />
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

      {tab === "messages" && (
        <div className="max-w-2xl space-y-3">
          {p.shared && client?.pin_hash ? (
            <p className="text-xs text-muted">Shown on {who}&apos;s client page.</p>
          ) : (
            <p className="text-xs text-muted">Notes for you: turn on the client page and share this project (Settings) for {who} to see them.</p>
          )}
          {messages?.length ? (
            <ul className="space-y-3">
              {messages.map((m) => (
                <li key={m.id} className={`border-l-2 pl-3 text-sm ${m.from_client ? "border-brand" : "border-line"}`}>
                  <p className="text-xs text-muted">
                    <span className="font-medium text-ink">{m.author || (m.from_client ? "Client" : "You")}</span> · {date(m.created_at)}
                  </p>
                  <p className="whitespace-pre-wrap">{m.body}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No messages yet.</p>
          )}
          <form action={postMessage} className="space-y-2">
            <input type="hidden" name="project_id" value={p.id} />
            <textarea name="body" required rows={3} className="input" placeholder="Write a message" aria-label="Message" />
            <Submit pendingText="Sending…">Send</Submit>
          </form>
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
          {(invoices?.length ?? 0) > 0 && (
            <div className="text-sm">
              <h2 className="h2 mb-1">Invoices</h2>
              {invoices!.map((i) => (
                <Link key={i.id} href={`/app/invoices/${i.id}`} className="link block">
                  {i.number} · {money(i.total)} · {i.status}
                </Link>
              ))}
            </div>
          )}
          <form action={deleteProject} className="border-t border-line pt-4">
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="client_id" value={p.client_id ?? ""} />
            <ConfirmSubmit className="btn-danger -ml-2.5" message={`Delete ${p.name}, its to-dos, proofs, time and messages?`}>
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

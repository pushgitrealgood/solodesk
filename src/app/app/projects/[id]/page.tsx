import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectBadge } from "@/components/badges";
import { ActionButton, AutoCheck, ConfirmSubmit, Submit } from "@/components/ui";
import { date, money, relDays } from "@/lib/format";
import { requireUser } from "@/lib/supabase/server";
import { PROJECT_STATUS, type Invoice, type Message, type Project, type ProjectStatus, type Task } from "@/lib/types";
import { addTask, createInvoice, deleteProject, deleteTask, postMessage, toggleTask, updateProject } from "../../actions";

export default async function ProjectPage({ params }: PageProps<"/app/projects/[id]">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data: project } = await supabase.from("projects").select("*").eq("id", id).maybeSingle<Project>();
  if (!project) notFound();
  const [{ data: tasks }, { data: messages }, { data: clients }, { data: invoices }] = await Promise.all([
    supabase.from("tasks").select("*").eq("project_id", id).order("done").order("position").returns<Task[]>(),
    supabase.from("messages").select("*").eq("project_id", id).order("created_at").returns<Message[]>(),
    supabase.from("clients").select("id, name, pin_hash").order("name"),
    supabase.from("invoices").select("id, number, total, status").eq("project_id", id).returns<Invoice[]>(),
  ]);
  const client = clients?.find((c) => c.id === project.client_id);
  const mine = (tasks ?? []).filter((t) => !t.for_client);
  const theirs = (tasks ?? []).filter((t) => t.for_client);
  const invoiced = (invoices ?? []).reduce((s, i) => s + Number(i.total), 0);
  const today = new Date().toISOString().slice(0, 10);

  const taskList = (list: Task[], empty: string) =>
    list.length ? (
      <ul className="divide-y divide-line">
        {list.map((t) => (
          <li key={t.id} className="group flex items-center gap-3 py-2">
            <AutoCheck checked={t.done} label={t.title} onSave={toggleTask.bind(null, t.id)} />
            <span className={`flex-1 text-sm ${t.done ? "text-muted line-through" : ""}`}>
              {t.title}
              {!t.visible_to_client && <span className="ml-2 text-xs text-muted">(private)</span>}
            </span>
            {t.due && !t.done && <span className={`text-xs ${t.due < today ? "font-semibold text-bad" : "text-muted"}`}>{relDays(t.due)}</span>}
            <span className="opacity-0 transition group-hover:opacity-100">
              <ActionButton action={deleteTask.bind(null, t.id)}>✕</ActionButton>
            </span>
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-sm text-muted">{empty}</p>
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/app/projects" className="text-sm text-muted hover:text-ink">
          ← Projects
        </Link>
        <h1 className="h1">{project.name}</h1>
        <ProjectBadge status={project.status} />
        {client && (
          <Link href={`/app/clients/${client.id}`} className="link text-sm">
            {client.name}
          </Link>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card">
            <h2 className="h2 mb-2">Your to-dos</h2>
            {taskList(mine, "Nothing on your list yet.")}
            <form action={addTask} className="mt-3 flex flex-wrap gap-2">
              <input type="hidden" name="project_id" value={project.id} />
              <input name="title" required className="input min-w-48 flex-1" placeholder="Add a to-do" aria-label="New to-do" />
              <input name="due" type="date" className="input w-auto" aria-label="Due date" />
              <label className="flex items-center gap-1.5 text-xs text-muted">
                <input type="checkbox" name="private" className="accent-brand" /> Private
              </label>
              <Submit className="btn" pendingText="Adding…">
                Add
              </Submit>
            </form>
          </section>

          <section className="card">
            <h2 className="h2">Waiting on {client?.name ?? "the client"}</h2>
            <p className="mb-2 text-sm text-muted">Things you need from them. They can tick these off on their client page.</p>
            {taskList(theirs, "Nothing needed from them right now.")}
            <form action={addTask} className="mt-3 flex flex-wrap gap-2">
              <input type="hidden" name="project_id" value={project.id} />
              <input type="hidden" name="for_client" value="on" />
              <input name="title" required className="input min-w-48 flex-1" placeholder="e.g. Send the logo files" aria-label="New request for the client" />
              <input name="due" type="date" className="input w-auto" aria-label="Due date" />
              <Submit className="btn-quiet" pendingText="Adding…">
                Ask
              </Submit>
            </form>
          </section>

          <section className="card">
            <h2 className="h2 mb-3">Messages</h2>
            <div className="space-y-3">
              {(messages ?? []).map((m) => (
                <div key={m.id} className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${m.from_client ? "bg-paper" : "ml-auto bg-brand-soft"}`}>
                  <p className="text-xs font-semibold text-muted">
                    {m.author || (m.from_client ? "Client" : "You")} · {date(m.created_at)}
                  </p>
                  <p className="whitespace-pre-wrap">{m.body}</p>
                </div>
              ))}
              {!messages?.length && <p className="text-sm text-muted">No messages yet. {project.shared && client?.pin_hash ? "Your client sees these on their page." : ""}</p>}
            </div>
            <form action={postMessage} className="mt-3 space-y-2">
              <input type="hidden" name="project_id" value={project.id} />
              <textarea name="body" required rows={2} className="input" placeholder="Write a message" aria-label="Message" />
              <Submit className="btn" pendingText="Sending…">
                Send
              </Submit>
            </form>
          </section>
        </div>

        <div className="space-y-6">
          <form action={updateProject} className="card space-y-3">
            <h2 className="h2">Details</h2>
            <input type="hidden" name="id" value={project.id} />
            <div>
              <label className="label" htmlFor="name">
                Name
              </label>
              <input id="name" name="name" required className="input" defaultValue={project.name} />
            </div>
            <div>
              <label className="label" htmlFor="client_id">
                Client
              </label>
              <select id="client_id" name="client_id" className="input" defaultValue={project.client_id ?? ""}>
                <option value="">No client</option>
                {(clients ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="status">
                  Stage
                </label>
                <select id="status" name="status" className="input" defaultValue={project.status}>
                  {(Object.keys(PROJECT_STATUS) as ProjectStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {PROJECT_STATUS[s]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="quote">
                  Price (£)
                </label>
                <input id="quote" name="quote" inputMode="decimal" className="input" defaultValue={project.quote ?? ""} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="due">
                Due
              </label>
              <input id="due" name="due" type="date" className="input" defaultValue={project.due ?? ""} />
            </div>
            <div>
              <label className="label" htmlFor="notes">
                Notes (just for you)
              </label>
              <textarea id="notes" name="notes" rows={4} className="input" defaultValue={project.notes} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="shared" defaultChecked={project.shared} className="accent-brand" /> Show on the client&apos;s page
            </label>
            <Submit>Save</Submit>
          </form>

          <section className="card space-y-2 text-sm">
            <h2 className="h2">Money</h2>
            {project.quote != null && (
              <p className="flex justify-between">
                <span className="text-muted">Price</span> {money(project.quote)}
              </p>
            )}
            <p className="flex justify-between">
              <span className="text-muted">Invoiced</span> {money(invoiced)}
            </p>
            {(invoices ?? []).map((i) => (
              <Link key={i.id} href={`/app/invoices/${i.id}`} className="link block">
                {i.number} · {money(i.total)} · {i.status}
              </Link>
            ))}
            <form action={createInvoice}>
              <input type="hidden" name="project_id" value={project.id} />
              <input type="hidden" name="client_id" value={project.client_id ?? ""} />
              <Submit className="btn-quiet mt-1 w-full" pendingText="Creating…">
                Invoice this project
              </Submit>
            </form>
          </section>

          <form action={deleteProject} className="text-right">
            <input type="hidden" name="id" value={project.id} />
            <ConfirmSubmit message="Delete this project, its to-dos and messages?">Delete project</ConfirmSubmit>
          </form>
        </div>
      </div>
    </div>
  );
}

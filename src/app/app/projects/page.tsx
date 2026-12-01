import Link from "next/link";
import { ProjectBadge } from "@/components/badges";
import { Submit } from "@/components/ui";
import { date, money0 } from "@/lib/format";
import { requireUser } from "@/lib/supabase/server";
import { PROJECT_STATUS, type Project, type ProjectStatus } from "@/lib/types";
import { createProject } from "../actions";

export const metadata = { title: "Projects" };

const ORDER: ProjectStatus[] = ["active", "quoted", "enquiry", "on_hold", "done"];

export default async function ProjectsPage() {
  const { supabase } = await requireUser();
  const [{ data: projects }, { data: clients }, { data: tasks }] = await Promise.all([
    supabase.from("projects").select("*").order("due", { nullsFirst: false }).returns<Project[]>(),
    supabase.from("clients").select("id, name, status").order("name"),
    supabase.from("tasks").select("project_id, done"),
  ]);
  const clientName = (id: string | null) => clients?.find((c) => c.id === id)?.name ?? "No client";
  const progress = (id: string) => {
    const t = (tasks ?? []).filter((x) => x.project_id === id);
    return t.length ? `${t.filter((x) => x.done).length}/${t.length}` : "";
  };
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <h1 className="h1">Projects</h1>
        {ORDER.map((status) => {
          const list = (projects ?? []).filter((p) => p.status === status);
          if (!list.length) return null;
          return (
            <section key={status} className="space-y-2">
              <h2 className="label">
                {PROJECT_STATUS[status]} · {list.length}
              </h2>
              <ul className="card divide-y divide-line p-0">
                {list.map((p) => (
                  <li key={p.id}>
                    <Link href={`/app/projects/${p.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 hover:bg-paper">
                      <span className="font-semibold">{p.name}</span>
                      <span className="text-sm text-muted">{clientName(p.client_id)}</span>
                      <span className="ml-auto flex items-center gap-3 text-sm text-muted">
                        {progress(p.id) && <span>{progress(p.id)} tasks</span>}
                        {p.quote != null && <span>{money0(p.quote)}</span>}
                        {p.due && <span className={p.due < today && status !== "done" ? "text-bad" : ""}>due {date(p.due)}</span>}
                        <ProjectBadge status={p.status} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        {!projects?.length && <p className="card text-sm text-muted">No projects yet. Start one on the right.</p>}
      </div>

      <form action={createProject} className="card h-fit space-y-3">
        <h2 className="h2">New project</h2>
        <div>
          <label className="label" htmlFor="name">
            Name
          </label>
          <input id="name" name="name" required className="input" placeholder="e.g. Logo and brand pack" />
        </div>
        <div>
          <label className="label" htmlFor="client_id">
            Client
          </label>
          <select id="client_id" name="client_id" className="input">
            <option value="">No client</option>
            {(clients ?? [])
              .filter((c) => c.status !== "past")
              .map((c) => (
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
            <select id="status" name="status" className="input" defaultValue="active">
              {ORDER.map((s) => (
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
            <input id="quote" name="quote" inputMode="decimal" className="input" placeholder="0" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="due">
            Due
          </label>
          <input id="due" name="due" type="date" className="input" />
        </div>
        <Submit>Create project</Submit>
      </form>
    </div>
  );
}

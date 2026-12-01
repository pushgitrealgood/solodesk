import { ProjectsGantt, type GanttProject } from "@/components/ProjectsGantt";
import { requireUser } from "@/lib/supabase/server";
import { todayIso } from "@/lib/tax";

/** Home: every open project on one timeline. */
export async function ProjectsOverview() {
  const { supabase } = await requireUser();
  const [{ data: projects }, { data: clients }, { data: tasks }, { data: invoices }] = await Promise.all([
    supabase.from("projects").select("id, name, client_id, status, created_at, due").in("status", ["enquiry", "quoted", "active", "on_hold"]).order("due", { nullsFirst: false }),
    supabase.from("clients").select("id, name"),
    supabase.from("tasks").select("project_id, due").eq("done", false).not("due", "is", null),
    supabase.from("invoices").select("due_date").eq("status", "sent"),
  ]);
  const clientName = (id: string | null) => clients?.find((c) => c.id === id)?.name ?? "No client";
  const rows: GanttProject[] = (projects ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    client: clientName(p.client_id),
    status: p.status,
    start: p.created_at.slice(0, 10),
    due: p.due,
    todos: (tasks ?? []).filter((t) => t.project_id === p.id).map((t) => t.due!),
  }));
  rows.sort((a, b) => a.client.localeCompare(b.client));
  const dueDates = [...(projects ?? []).filter((p) => p.due).map((p) => p.due!), ...(tasks ?? []).map((t) => t.due!), ...(invoices ?? []).map((i) => i.due_date)];
  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold">Projects</h2>
      <ProjectsGantt projects={rows} dueDates={dueDates} today={todayIso()} />
    </section>
  );
}

import Link from "next/link";
import { Section } from "@/components/Section";
import { Timer } from "@/components/Timer";
import { Submit } from "@/components/ui";
import { date, hm } from "@/lib/format";
import { requireUser } from "@/lib/supabase/server";
import { isoDaysFromToday, todayIso } from "@/lib/tax";
import type { TimeEntry } from "@/lib/types";
import { startTimerFrom } from "./actions";

/** This week's hours by project, the running timer, and the latest entries. */
export async function TimeSummary() {
  const { supabase } = await requireUser();
  const today = todayIso();
  const monday = isoDaysFromToday(-((new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7));
  const [{ data: entries }, { data: projects }, { data: clients }] = await Promise.all([
    supabase.from("time_entries").select("*").or(`date.gte.${isoDaysFromToday(-60)},running_since.not.is.null`).order("date", { ascending: false }).order("created_at", { ascending: false }).returns<TimeEntry[]>(),
    supabase.from("projects").select("id, name, client_id, status").order("name"),
    supabase.from("clients").select("id, name"),
  ]);
  const project = (id: string) => projects?.find((p) => p.id === id);
  const clientName = (id: string | null) => clients?.find((c) => c.id === id)?.name ?? "";
  const running = (entries ?? []).find((e) => e.running_since);
  const week = (entries ?? []).filter((e) => e.date >= monday);
  const weekMinutes = week.reduce((s, e) => s + e.minutes, 0);
  const byProject = Object.entries(
    week.reduce<Record<string, number>>((acc, e) => ({ ...acc, [e.project_id]: (acc[e.project_id] ?? 0) + e.minutes }), {}),
  ).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...byProject.map(([, m]) => m));
  const live = (projects ?? []).filter((p) => ["enquiry", "quoted", "active"].includes(p.status));

  return (
    <Section id="time" title="Time" meta={`${hm(weekMinutes)} h this week${running ? ` · timing ${project(running.project_id)?.name ?? ""}` : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        {running ? (
          <Timer projectId={running.project_id} runningSince={running.running_since} baseMinutes={running.minutes} label={project(running.project_id)?.name} />
        ) : (
          <form action={startTimerFrom} className="flex gap-1.5">
            <select name="project_id" required className="input w-56" aria-label="Project">
              <option value="">Start a timer on…</option>
              {live.map((p) => (
                <option key={p.id} value={p.id}>
                  {clientName(p.client_id) ? `${clientName(p.client_id)}: ` : ""}
                  {p.name}
                </option>
              ))}
            </select>
            <Submit className="btn" pendingText="…">
              ▶ Start
            </Submit>
          </form>
        )}
        <span className="text-xs text-muted">Log time by hand or invoice hours on each project.</span>
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <h3 className="mb-1 text-xs font-semibold text-muted">This week (from {date(monday)})</h3>
          {byProject.length ? (
            <ul className="space-y-1.5 text-sm">
              {byProject.map(([id, minutes]) => {
                const p = project(id);
                return (
                  <li key={id}>
                    <div className="flex justify-between gap-2">
                      <Link href={p?.client_id ? `/app/clients/${p.client_id}#p-${id}` : "/app"} className="truncate hover:text-brand">
                        {p?.name} <span className="text-muted">· {clientName(p?.client_id ?? null)}</span>
                      </Link>
                      <span className="tabular-nums">{hm(minutes)}</span>
                    </div>
                    <div className="mt-0.5 h-1.5 rounded-full bg-line">
                      <div className="h-full rounded-full bg-go" style={{ width: `${(minutes / max) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted">No time logged this week.</p>
          )}
        </div>
        <div>
          <h3 className="mb-1 text-xs font-semibold text-muted">Latest</h3>
          {entries?.length ? (
            <table className="tbl">
              <tbody>
                {entries
                  .filter((e) => !e.running_since)
                  .slice(0, 8)
                  .map((e) => (
                    <tr key={e.id}>
                      <td className="whitespace-nowrap text-muted">{date(e.date)}</td>
                      <td className="max-w-48 truncate">
                        {project(e.project_id)?.name}
                        {e.note && <span className="text-muted"> · {e.note}</span>}
                      </td>
                      <td className="text-right tabular-nums">{hm(e.minutes)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-muted">Nothing yet.</p>
          )}
        </div>
      </div>
    </Section>
  );
}

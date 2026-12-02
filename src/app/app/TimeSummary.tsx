import Link from "next/link";
import { RangePicker } from "@/components/RangePicker";
import { Section } from "@/components/Section";
import { SortTable } from "@/components/SortTable";
import { TimeFilters } from "@/components/TimeFilters";
import { Timer } from "@/components/Timer";
import { Submit } from "@/components/ui";
import { date, hm, money } from "@/lib/format";
import { resolveRange } from "@/lib/range";
import { requireUser } from "@/lib/supabase/server";
import type { TimeEntry } from "@/lib/types";
import { startTimerFrom } from "./actions";

/** Time: the running timer, then every entry in a period (filter by client or project), with totals. */
export async function TimeSummary({ sp = {} }: { sp?: Record<string, string | string[] | undefined> }) {
  const { supabase } = await requireUser();
  const range = resolveRange(sp, undefined, "w");
  const clientId = typeof sp.client === "string" ? sp.client : "";
  const projectId = typeof sp.project === "string" ? sp.project : "";
  const [{ data: entries }, { data: running }, { data: projects }, { data: clients }] = await Promise.all([
    supabase.from("time_entries").select("*, task:tasks(title)").gte("date", range.from).lte("date", range.to).is("running_since", null).order("date", { ascending: false }).returns<TimeEntry[]>(),
    supabase.from("time_entries").select("*").not("running_since", "is", null).limit(1).maybeSingle<TimeEntry>(),
    supabase.from("projects").select("id, name, client_id, status, hourly_rate").order("name"),
    supabase.from("clients").select("id, name").order("name"),
  ]);
  const project = (id: string) => projects?.find((p) => p.id === id);
  const clientName = (id: string | null) => clients?.find((c) => c.id === id)?.name ?? "";
  const shown = (entries ?? []).filter((e) => (!projectId || e.project_id === projectId) && (!clientId || project(e.project_id)?.client_id === clientId));
  const total = shown.reduce((s, e) => s + e.minutes, 0);
  const notInvoiced = shown.filter((e) => !e.invoice_id).reduce((s, e) => s + e.minutes, 0);
  const value = shown.reduce((s, e) => s + (e.minutes / 60) * Number(project(e.project_id)?.hourly_rate ?? 0), 0);
  const byProject = Object.entries(shown.reduce<Record<string, number>>((acc, e) => ({ ...acc, [e.project_id]: (acc[e.project_id] ?? 0) + e.minutes }), {})).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...byProject.map(([, m]) => m));
  const live = (projects ?? []).filter((p) => ["enquiry", "quoted", "active"].includes(p.status));

  return (
    <Section id="time" title="Time" meta={`${hm(total)} h · ${range.label}`}>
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
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <RangePicker value={range.key} from={range.from} to={range.to} base="/app/time" fallback="w" />
        <TimeFilters clients={clients ?? []} projects={projects ?? []} />
      </div>

      <div className="stats">
        <Stat label="Logged" value={`${hm(total)} h`} />
        <Stat label="Not invoiced yet" value={`${hm(notInvoiced)} h`} />
        <Stat label="Worth (at project rates)" value={value ? money(value) : "—"} />
        <Stat label="Entries" value={String(shown.length)} />
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0">
          {shown.length ? (
            <SortTable
              columns={[{ label: "Date" }, { label: "Project" }, { label: "Notes", className: "hidden md:table-cell" }, { label: "Time", right: true }, { label: "Invoiced", right: true }]}
              initial={0}
              rows={shown.map((e) => {
                const p = project(e.project_id);
                return {
                  key: e.id,
                  sort: [e.date, `${clientName(p?.client_id ?? null)} ${p?.name ?? ""}`, e.note, e.minutes, e.invoice_id ? 1 : 0],
                  cells: [
                    <span key="d" className="whitespace-nowrap text-muted">{date(e.date)}</span>,
                    <Link key="p" href={`/app/projects/${e.project_id}?tab=time`} className="hover:text-brand">
                      {p?.name}
                      <span className="block text-xs text-muted">{clientName(p?.client_id ?? null)}</span>
                    </Link>,
                    <span key="n" className="text-muted">{e.note || "—"}</span>,
                    <span key="t" className="tabular-nums">{hm(e.minutes)}</span>,
                    e.invoice_id ? (
                      <Link key="i" href={`/app/invoices/${e.invoice_id}`} className="text-xs text-muted hover:text-brand">
                        yes
                      </Link>
                    ) : (
                      <span key="i" className="text-xs text-muted">—</span>
                    ),
                  ],
                };
              })}
            />
          ) : (
            <p className="text-sm text-muted">No time logged for this period{clientId || projectId ? " and filter" : ""}.</p>
          )}
        </div>
        <div>
          <h3 className="mb-2 text-xs font-semibold text-muted">By project</h3>
          {byProject.length ? (
            <ul className="space-y-2 text-sm">
              {byProject.map(([id, minutes]) => (
                <li key={id}>
                  <div className="flex justify-between gap-2">
                    <span className="truncate">{project(id)?.name}</span>
                    <span className="tabular-nums">{hm(minutes)}</span>
                  </div>
                  <div className="mt-0.5 h-1.5 rounded-full bg-line">
                    <div className="h-full rounded-full bg-go" style={{ width: `${(minutes / max) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">—</p>
          )}
        </div>
      </div>
    </Section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat">
      <p className="stat-label">{label}</p>
      <p className="stat-value text-xl">{value}</p>
    </div>
  );
}

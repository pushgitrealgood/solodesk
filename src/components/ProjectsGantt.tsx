"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { setProjectDue } from "@/app/app/actions";
import { date } from "@/lib/format";

export type GanttProject = { id: string; name: string; client: string; status: string; start: string; due: string | null; todos: string[] };

const DAY = 86_400_000;
const day = (iso: string) => Date.parse(`${iso.slice(0, 10)}T12:00:00Z`);
const isoOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const BAR: Record<string, string> = {
  active: "bg-good/80",
  quoted: "bg-brand/60",
  enquiry: "bg-muted/40",
  on_hold: "bg-muted/25 [background-image:repeating-linear-gradient(45deg,transparent_0_4px,rgb(255_255_255/0.6)_4px_8px)]",
};

/**
 * Every open project as a bar from start to deadline, grouped by client, with today marked and a
 * "busy weeks" strip on top (how much is due each week). Drag a bar's end to move that deadline.
 */
export function ProjectsGantt({ projects, dueDates, today }: { projects: GanttProject[]; dueDates: string[]; today: string }) {
  const area = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ id: string; at: string } | null>(null);
  const [moved, setMoved] = useState<Record<string, string>>({});
  const [, start] = useTransition();
  if (!projects.length) return <p className="text-sm text-muted">No projects on the go.</p>;

  const t = day(today);
  const dueOf = (p: GanttProject) => (drag?.id === p.id ? drag.at : (moved[p.id] ?? p.due));
  const starts = projects.map((p) => day(p.start));
  const ends = projects.map((p) => (dueOf(p) ? day(dueOf(p)!) : t + 14 * DAY));
  // a window around today: back to the earliest start (max 4 months), forward past the last deadline (max 8 months)
  const from0 = Math.max(Math.min(t - 14 * DAY, ...starts), t - 120 * DAY);
  const to0 = Math.min(Math.max(t + 42 * DAY, ...ends) + 7 * DAY, t + 240 * DAY);
  const monday = (ms: number) => ms - ((new Date(ms).getUTCDay() + 6) % 7) * DAY;
  const from = monday(from0);
  const to = monday(to0) + 7 * DAY;
  const pct = (ms: number) => Math.min(100, Math.max(0, ((ms - from) / (to - from)) * 100));
  const weeks: number[] = [];
  for (let w = from; w < to; w += 7 * DAY) weeks.push(w);

  // busy weeks: deadlines, to-dos and invoices due in each week
  const load = weeks.map((w) => dueDates.filter((d) => day(d) >= w && day(d) < w + 7 * DAY).length);
  const maxLoad = Math.max(1, ...load);

  const dateAt = (clientX: number) => {
    const r = area.current!.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    return isoOf(Math.round((from + f * (to - from)) / DAY) * DAY + DAY / 2);
  };
  const onUp = () => {
    if (!drag) return;
    const { id, at } = drag;
    setDrag(null);
    setMoved((m) => ({ ...m, [id]: at }));
    start(() => setProjectDue(id, at));
  };

  const groups = [...new Set(projects.map((p) => p.client))];
  const label = "w-36 shrink-0 truncate pr-3 text-sm sm:w-48";

  return (
    <div className="overflow-x-auto [scrollbar-width:thin]">
      <div className="min-w-[44rem] select-none" onPointerMove={(e) => drag && setDrag({ ...drag, at: dateAt(e.clientX) })} onPointerUp={onUp} onPointerCancel={onUp}>
        {/* weeks + busy strip */}
        <div className="flex items-end">
          <div className={`${label} text-xs text-muted`}>Busy weeks</div>
          <div ref={area} className="relative h-12 flex-1">
            {weeks.map((w, i) => (
              <div key={w} className="absolute bottom-0 flex h-full flex-col justify-end" style={{ left: `${pct(w)}%`, width: `${pct(w + 7 * DAY) - pct(w)}%` }}>
                {load[i] > 0 && (
                  <div
                    title={`Week of ${date(isoOf(w))}: ${load[i]} due`}
                    className={`mx-0.5 rounded-t ${load[i] / maxLoad > 0.66 ? "bg-bad/70" : load[i] / maxLoad > 0.33 ? "bg-warn/60" : "bg-good/50"}`}
                    style={{ height: `${Math.max(12, (load[i] / maxLoad) * 70)}%` }}
                  />
                )}
                <span className="border-l border-line pl-0.5 text-[10px] whitespace-nowrap text-muted">{i % 2 === 0 ? new Date(w).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }) : ""}</span>
              </div>
            ))}
          </div>
        </div>

        {groups.map((g) => (
          <div key={g} className="border-t border-line py-1">
            <p className="py-1 text-xs font-semibold text-muted">{g}</p>
            {projects
              .filter((p) => p.client === g)
              .map((p) => {
                const due = dueOf(p);
                const s = pct(day(p.start));
                const e = due ? pct(day(due)) : pct(t + 14 * DAY);
                const late = due && due < today && p.status !== "done";
                return (
                  <div key={p.id} className="flex items-center py-1">
                    <Link href={`/app/projects/${p.id}`} className={`${label} hover:text-brand`}>
                      {p.name}
                    </Link>
                    <div className="relative h-6 flex-1">
                      {weeks.map((w) => (
                        <div key={w} className="absolute inset-y-0 border-l border-line/60" style={{ left: `${pct(w)}%` }} />
                      ))}
                      <div className="absolute inset-y-0 z-10 w-0.5 bg-brand" style={{ left: `${pct(t)}%` }} />
                      <Link
                        href={`/app/projects/${p.id}`}
                        title={`${p.name}: ${date(p.start)} → ${due ? date(due) : "no deadline"}`}
                        className={`absolute top-1 h-4 rounded ${BAR[p.status] ?? "bg-muted/40"} ${due ? "" : "[mask-image:linear-gradient(to_right,black_70%,transparent)]"}`}
                        style={{ left: `${s}%`, width: `${Math.max(1, e - s)}%` }}
                      />
                      {p.todos.map((d, i) => (
                        <span key={i} title={`To-do due ${date(d)}`} className="absolute top-2 z-10 size-2 -translate-x-1/2 rounded-full border border-white bg-ink" style={{ left: `${pct(day(d))}%` }} />
                      ))}
                      {/* the deadline handle */}
                      <span
                        role="slider"
                        aria-label={`${p.name} deadline ${due ? date(due) : "not set"}; drag to move`}
                        aria-valuenow={due ? day(due) : 0}
                        aria-valuetext={due ? date(due) : "none"}
                        tabIndex={0}
                        onPointerDown={(ev) => {
                          ev.preventDefault();
                          (ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId);
                          setDrag({ id: p.id, at: due ?? isoOf(t + 14 * DAY) });
                        }}
                        className={`absolute top-0 z-20 h-6 w-2 -translate-x-1/2 cursor-ew-resize touch-none rounded-sm border-2 border-white shadow ${late ? "bg-bad" : due ? "bg-ink" : "bg-muted"}`}
                        style={{ left: `${e}%` }}
                      >
                        {drag?.id === p.id && (
                          <span className="pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2 rounded bg-ink px-1.5 py-0.5 text-[11px] whitespace-nowrap text-white">{date(drag.at)}</span>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        ))}
        <p className="mt-1 text-[11px] text-muted">
          Bars run from start to deadline (faded: no deadline yet). Drag the end of a bar to move its deadline. The orange line is today.
        </p>
      </div>
    </div>
  );
}

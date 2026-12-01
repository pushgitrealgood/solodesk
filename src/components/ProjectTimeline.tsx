"use client";

import { useRef, useState, useTransition } from "react";
import { setProjectDue, setTaskDue } from "@/app/app/actions";
import { date } from "@/lib/format";

export type TimelineKind = "start" | "quote" | "proof" | "approved" | "changes" | "invoice" | "paid" | "todo" | "request" | "due";
/** `taskId` makes an open to-do's dot draggable (to change its due date). */
export type TimelineEvent = { date: string; kind: TimelineKind; label: string; done?: boolean; taskId?: string };

const COLOR: Record<TimelineKind, string> = {
  start: "bg-ink border-ink",
  quote: "bg-good border-good",
  proof: "bg-brand border-brand",
  approved: "bg-good border-good",
  changes: "bg-bad border-bad",
  invoice: "bg-warn border-warn",
  paid: "bg-good border-good",
  todo: "bg-ink border-ink",
  request: "bg-warn border-warn",
  due: "bg-bad border-bad",
};
const LEGEND: [TimelineKind, string][] = [
  ["proof", "Sent for approval"],
  ["approved", "Approved / paid"],
  ["invoice", "Invoices & requests"],
  ["todo", "To-dos"],
];

const DAY = 86_400_000;
const day = (iso: string) => Date.parse(`${iso.slice(0, 10)}T12:00:00Z`);
const isoOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);

type Drag = { key: string; taskId?: string; deadline?: boolean; at: string };

/**
 * A project from start to deadline on one line: milestones as dots (hollow = still to come), today marked,
 * the deadline flagged. Hover or focus a dot for what it is. With `projectId` (your side), drag the deadline
 * flag or an open to-do's dot to change its date. Scrolls sideways on small screens.
 */
export function ProjectTimeline({ start, due, today, events, projectId }: { start: string; due: string | null; today: string; events: TimelineEvent[]; projectId?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [moved, setMoved] = useState<Record<string, string>>({});
  const [, startSave] = useTransition();

  const dates = [start, today, ...(due ? [due] : []), ...events.map((e) => e.date)].map(day);
  const from = Math.min(...dates);
  const to = Math.max(...dates, due ? day(due) : day(today) + 14 * DAY) + 10 * DAY;
  const pos = (iso: string) => ((day(iso) - from) / (to - from || 1)) * 100;
  const dateAt = (clientX: number) => {
    const r = box.current!.getBoundingClientRect();
    const pct = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    return isoOf(Math.round((from + pct * (to - from)) / DAY) * DAY + DAY / 2);
  };

  const ticks: { label: string; at: number }[] = [];
  const d = new Date(from);
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + 1);
  while (d.getTime() < to) {
    ticks.push({ label: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }), at: ((d.getTime() - from) / (to - from)) * 100 });
    d.setUTCMonth(d.getUTCMonth() + 1);
  }

  const deadline = drag?.deadline ? drag.at : (moved.deadline ?? due);
  const placedEvents = events.map((e, i) => {
    const key = e.taskId ?? `e${i}`;
    const at = drag?.key === key ? drag.at : (moved[key] ?? e.date);
    return { ...e, key, date: at };
  });
  const sorted = [...placedEvents].sort((a, b) => a.date.localeCompare(b.date));
  const placed: ((typeof sorted)[number] & { left: number; row: number })[] = [];
  for (const e of sorted) {
    const left = pos(e.date);
    const row = placed.filter((p) => Math.abs(p.left - left) < 2.2).length;
    placed.push({ ...e, left, row });
  }
  const rows = Math.max(1, ...placed.map((p) => p.row + 1));
  const overdue = deadline && deadline < today;
  const flagTop = 2.7 + (rows - 1) * 1.1;

  const grab = (next: Drag) => (e: React.PointerEvent) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag(next);
  };
  const onMove = (e: React.PointerEvent) => drag && setDrag({ ...drag, at: dateAt(e.clientX) });
  const onUp = () => {
    if (!drag) return;
    const { key, taskId, deadline: isDeadline, at } = drag;
    setDrag(null);
    setMoved((m) => ({ ...m, [isDeadline ? "deadline" : key]: at }));
    if (isDeadline && projectId) startSave(() => setProjectDue(projectId, at));
    else if (taskId) startSave(() => setTaskDue(taskId, at));
  };

  return (
    <div className="pb-1">
      <div className="relative mx-4 select-none" style={{ height: `${4.6 + rows * 1.1}rem` }}>
      <div ref={box} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} className="absolute inset-0">
        <div className="absolute top-8 right-0 left-0 h-1 rounded-full bg-line" />
        <div className="absolute top-8 left-0 h-1 rounded-full bg-ink/70" style={{ width: `${Math.min(100, pos(today))}%` }} />

        {ticks.map((t) => (
          <div key={t.label + t.at} className="absolute top-0 text-[11px] text-muted" style={{ left: `${t.at}%` }}>
            <span className="block h-7 border-l border-line pl-1">{t.label}</span>
          </div>
        ))}

        <div className="absolute top-5 z-10 -translate-x-1/2" style={{ left: `${pos(today)}%` }}>
          <div className="mx-auto h-7 w-0.5 bg-brand" />
          <span className="block rounded bg-brand px-1 text-[10px] font-semibold text-white">Today</span>
        </div>

        <div className="absolute text-[11px] font-medium whitespace-nowrap text-ink" style={{ left: `${pos(start)}%`, top: `${flagTop}rem` }}>
          <span className="block h-2 border-l-2 border-current" />
          Started {date(start)}
        </div>
        {deadline && (
          <div
            onPointerDown={projectId ? grab({ key: "deadline", deadline: true, at: deadline }) : undefined}
            title={projectId ? "Drag to move the deadline" : undefined}
            className={`absolute z-20 -translate-x-full text-right text-[11px] font-medium whitespace-nowrap ${overdue ? "text-bad" : "text-good"} ${projectId ? "cursor-ew-resize touch-none" : ""} ${drag?.deadline ? "rounded bg-white px-1 shadow" : ""}`}
            style={{ left: `${pos(deadline)}%`, top: `${flagTop}rem` }}
          >
            <span className="ml-auto block h-2 border-l-2 border-current" />
            {overdue ? "Overdue: was due" : "Due"} {date(deadline)}
            {projectId && <span className="ml-1 text-muted">⇆</span>}
          </div>
        )}

        {placed.map((e) => {
          const draggable = !!(projectId && e.taskId && e.done === false);
          const dragging = drag?.key === e.key;
          return (
            <span
              key={e.key}
              tabIndex={0}
              onPointerDown={draggable ? grab({ key: e.key, taskId: e.taskId, at: e.date }) : undefined}
              className={`group absolute z-20 size-3.5 -translate-x-1/2 rounded-full border-2 outline-none ${e.done === false ? "bg-white " + COLOR[e.kind].split(" ")[1] : COLOR[e.kind]} ${draggable ? "cursor-ew-resize touch-none" : ""} ${dragging ? "scale-125" : ""}`}
              style={{ left: `${e.left}%`, top: `${1.62 + e.row * 1.1}rem` }}
              aria-label={`${date(e.date)}: ${e.label}${draggable ? " (drag to move)" : ""}`}
            >
              <span
                className={`pointer-events-none absolute bottom-full z-30 mb-1.5 w-max max-w-56 rounded bg-ink px-2 py-1 text-xs text-white ${
                  e.left < 18 ? "-left-1" : e.left > 82 ? "-right-1" : "left-1/2 -translate-x-1/2"
                } ${dragging ? "block" : "hidden group-hover:block group-focus:block"}`}
              >
                <span className="block text-white/70">{date(e.date)}</span>
                {e.label}
                {draggable && !dragging && <span className="block text-white/60">Drag to move</span>}
              </span>
            </span>
          );
        })}
      </div>
      </div>
      <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 px-4 text-[11px] text-muted">
        {LEGEND.map(([k, l]) => (
          <span key={k} className="flex items-center gap-1">
            <span className={`size-2 rounded-full ${COLOR[k].split(" ")[0]}`} /> {l}
          </span>
        ))}
        <span className="flex items-center gap-1">
          <span className="size-2 rounded-full border border-muted bg-white" /> Still to come{projectId ? " (drag to move)" : ""}
        </span>
      </p>
    </div>
  );
}

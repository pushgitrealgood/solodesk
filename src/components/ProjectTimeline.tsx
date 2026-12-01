import { date } from "@/lib/format";

export type TimelineKind = "start" | "quote" | "proof" | "approved" | "changes" | "invoice" | "paid" | "todo" | "request" | "due";
export type TimelineEvent = { date: string; kind: TimelineKind; label: string; done?: boolean };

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
export const TIMELINE_LEGEND: [TimelineKind, string][] = [
  ["proof", "Proofs"],
  ["approved", "Approved / paid"],
  ["invoice", "Invoices & requests"],
  ["todo", "To-dos"],
];

const day = (iso: string) => Date.parse(`${iso.slice(0, 10)}T12:00:00Z`);

/**
 * A project from start to deadline on one line: milestones as dots (hollow = still to come), today marked,
 * the deadline flagged. Hover or focus a dot for what it is. Scrolls sideways on small screens.
 */
export function ProjectTimeline({ start, due, today, events }: { start: string; due: string | null; today: string; events: TimelineEvent[] }) {
  const dates = [start, today, ...(due ? [due] : []), ...events.map((e) => e.date)].map(day);
  const from = Math.min(...dates);
  // leave room after the last thing (or a fortnight past today when there's no deadline)
  const to = Math.max(...dates, due ? day(due) : day(today) + 14 * 86_400_000) + 3 * 86_400_000;
  const pos = (iso: string) => ((day(iso) - from) / (to - from || 1)) * 100;

  // month ticks
  const ticks: { label: string; at: number }[] = [];
  const d = new Date(from);
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + 1);
  while (d.getTime() < to) {
    ticks.push({ label: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }), at: ((d.getTime() - from) / (to - from)) * 100 });
    d.setUTCMonth(d.getUTCMonth() + 1);
  }

  // stack dots that land on (nearly) the same spot
  const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));
  const placed: (TimelineEvent & { left: number; row: number })[] = [];
  for (const e of sorted) {
    const left = pos(e.date);
    const row = placed.filter((p) => Math.abs(p.left - left) < 2.2).length;
    placed.push({ ...e, left, row });
  }
  const rows = Math.max(1, ...placed.map((p) => p.row + 1));
  const overdue = due && due < today;
  const flagTop = 2.7 + (rows - 1) * 1.1;

  return (
    <div className="overflow-x-auto pb-1 [scrollbar-width:thin]">
      <div className="relative min-w-[40rem] px-3" style={{ height: `${4.6 + rows * 1.1}rem` }}>
        {/* the line, done part darker */}
        <div className="absolute top-8 right-3 left-3 h-1 rounded-full bg-line" />
        <div className="absolute top-8 left-3 h-1 rounded-full bg-ink/70" style={{ width: `calc(${Math.min(100, pos(today))}% - 0.75rem)` }} />

        {ticks.map((t) => (
          <div key={t.label + t.at} className="absolute top-0 text-[11px] text-muted" style={{ left: `calc(${t.at}% )` }}>
            <span className="block h-7 border-l border-line pl-1">{t.label}</span>
          </div>
        ))}

        {/* today */}
        <div className="absolute top-5 z-10 -translate-x-1/2" style={{ left: `${pos(today)}%` }}>
          <div className="mx-auto h-7 w-0.5 bg-brand" />
          <span className="block rounded bg-brand px-1 text-[10px] font-semibold text-white">Today</span>
        </div>

        {/* start and deadline */}
        <Flag left={pos(start)} top={flagTop} label={`Started ${date(start)}`} tone="ink" />
        {due && <Flag left={pos(due)} top={flagTop} label={`${overdue ? "Overdue: was due" : "Due"} ${date(due)}`} tone={overdue ? "bad" : "good"} end />}

        {placed.map((e, i) => (
          <span
            key={i}
            tabIndex={0}
            className={`group absolute z-20 size-3.5 -translate-x-1/2 rounded-full border-2 outline-none ${e.done === false ? "bg-white " + COLOR[e.kind].split(" ")[1] : COLOR[e.kind]}`}
            style={{ left: `${e.left}%`, top: `${1.62 + e.row * 1.1}rem` }}
            aria-label={`${date(e.date)}: ${e.label}`}
          >
            <span className="pointer-events-none absolute bottom-full left-1/2 mb-1.5 hidden w-max max-w-56 -translate-x-1/2 rounded bg-ink px-2 py-1 text-xs text-white group-hover:block group-focus:block">
              <span className="block text-white/70">{date(e.date)}</span>
              {e.label}
            </span>
          </span>
        ))}
      </div>
      <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 px-3 text-[11px] text-muted">
        {TIMELINE_LEGEND.map(([k, l]) => (
          <span key={k} className="flex items-center gap-1">
            <span className={`size-2 rounded-full ${COLOR[k].split(" ")[0]}`} /> {l}
          </span>
        ))}
        <span className="flex items-center gap-1">
          <span className="size-2 rounded-full border border-muted bg-white" /> Still to come
        </span>
      </p>
    </div>
  );
}

function Flag({ left, top, label, tone, end }: { left: number; top: number; label: string; tone: "ink" | "bad" | "good"; end?: boolean }) {
  const cls = { ink: "text-ink", bad: "text-bad", good: "text-good" }[tone];
  return (
    <div className={`absolute text-[11px] font-medium whitespace-nowrap ${cls} ${end ? "-translate-x-full text-right" : ""}`} style={{ left: `${left}%`, top: `${top}rem` }}>
      <span className={`block h-2 border-l-2 ${end ? "ml-auto border-current" : "border-current"}`} />
      {label}
    </div>
  );
}

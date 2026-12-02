import Link from "next/link";
import { date, relDays } from "@/lib/format";

export type VEvent = { date: string; kind: "start" | "quote" | "approval" | "approved" | "changes" | "invoice" | "paid" | "todo" | "done" | "time" | "deadline"; title: string; sub?: string; href?: string; future?: boolean };

const DOT: Record<VEvent["kind"], string> = {
  start: "bg-ink",
  quote: "bg-good",
  approval: "bg-[#7c5cff]",
  approved: "bg-good",
  changes: "bg-bad",
  invoice: "bg-warn",
  paid: "bg-good",
  todo: "bg-ink",
  done: "bg-good",
  time: "bg-[#0e7490]",
  deadline: "bg-bad",
};

/** A project's story top to bottom: what happened, a Today line, then what's coming. */
export function VerticalTimeline({ events, today }: { events: VEvent[]; today: string }) {
  const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date) || (a.kind === "start" ? -1 : 0));
  const days = [...new Set(sorted.map((e) => e.date))];
  const todayIndex = days.findIndex((d) => d > today);
  const rows: ({ day: string } | { today: true })[] = [];
  days.forEach((d, i) => {
    if (i === todayIndex) rows.push({ today: true });
    rows.push({ day: d });
  });
  if (todayIndex === -1) rows.push({ today: true });

  return (
    <ol className="relative max-w-3xl">
      <span className="absolute top-2 bottom-2 left-[6.75rem] w-px bg-line" aria-hidden />
      {rows.map((r, i) =>
        "today" in r ? (
          <li key={`t${i}`} className="relative flex items-center gap-3 py-2">
            <span className="w-24 shrink-0 text-right text-xs font-semibold text-brand">Today</span>
            <span className="relative z-10 ml-[0.2rem] size-3 rounded-full border-2 border-white bg-brand ring-2 ring-brand/30" />
            <span className="h-px flex-1 bg-brand/40" />
          </li>
        ) : (
          <li key={r.day} className="relative flex gap-3 py-2">
            <span className="w-24 shrink-0 pt-0.5 text-right text-xs text-muted">
              <span className="block font-medium text-ink">{date(r.day)}</span>
              {relDays(r.day)}
            </span>
            <ul className="min-w-0 flex-1 space-y-2">
              {sorted
                .filter((e) => e.date === r.day)
                .map((e, j) => (
                  <li key={j} className="relative flex gap-3">
                    <span className={`relative z-10 mt-1 ml-[0.3rem] size-2.5 shrink-0 rounded-full ring-2 ring-white ${e.future ? "border-2 border-current bg-white text-muted" : DOT[e.kind]}`} />
                    <span className="min-w-0 text-sm">
                      {e.href ? (
                        <Link href={e.href} className={`block hover:text-brand ${e.future ? "text-muted" : ""}`}>
                          {e.title}
                        </Link>
                      ) : (
                        <span className={`block ${e.future ? "text-muted" : ""}`}>{e.title}</span>
                      )}
                      {e.sub && <span className="block text-xs text-muted">{e.sub}</span>}
                    </span>
                  </li>
                ))}
            </ul>
          </li>
        ),
      )}
    </ol>
  );
}

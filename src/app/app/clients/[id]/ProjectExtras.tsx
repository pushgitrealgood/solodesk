import { Timer } from "@/components/Timer";
import { ActionButton, Submit } from "@/components/ui";
import { Reveal } from "@/components/Reveal";
import { date, hm, money } from "@/lib/format";
import type { Project, TimeEntry } from "@/lib/types";
import { addTime, deleteTime, invoiceTime } from "../../actions";

/** Time on a project: timer, entries, add by hand, invoice the hours. */
export function TimePanel({ project, entries }: { project: Project; entries: TimeEntry[] }) {
  const running = entries.find((e) => e.running_since);
  const total = entries.reduce((s, e) => s + e.minutes, 0);
  const open = entries.filter((e) => !e.invoice_id && !e.running_since && e.minutes > 0);
  const openMinutes = open.reduce((s, e) => s + e.minutes, 0);
  const rate = project.hourly_rate != null ? Number(project.hourly_rate) : null;
  const recent = [...entries].filter((e) => !e.running_since).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-semibold text-muted">
        Logged {hm(total)} h logged{rate != null ? ` · ${money(rate)}/h` : ""}
        {project.quote != null && total > 0 ? ` · earning ${money(Number(project.quote) / (total / 60))}/h on the price` : ""}
      </h3>
      <div className="flex flex-wrap items-center gap-2">
        <Timer projectId={project.id} runningSince={running?.running_since ?? null} baseMinutes={running?.minutes ?? 0} />
        <Reveal label="+ Log time">
          <form action={addTime} className="flex flex-wrap gap-1.5">
            <input type="hidden" name="project_id" value={project.id} />
            <input name="duration" required autoFocus className="input w-20" placeholder="1:30" aria-label="Time (hours, or h:mm)" />
            <input name="date" type="date" className="input w-40" aria-label="Date" />
            <input name="note" className="input min-w-40 flex-1" placeholder="What on" aria-label="What on" />
            <Submit pendingText="…">Log</Submit>
          </form>
        </Reveal>
        {openMinutes > 0 && (
          <form action={invoiceTime.bind(null, project.id)} className="ml-auto">
            <Submit className="btn-quiet py-1" pendingText="Creating…">
              Invoice {hm(openMinutes)} h{rate != null ? ` (${money((openMinutes / 60) * rate)})` : ""}
            </Submit>
          </form>
        )}
      </div>
      {rate == null && openMinutes > 0 && <p className="text-xs text-muted">Set an hourly rate in the project&apos;s Settings to price invoiced hours.</p>}
      {recent.length > 0 && (
        <ul className="text-sm">
          {recent.map((e) => (
            <li key={e.id} className="group flex items-center gap-3 py-0.5">
              <span className="w-24 text-muted">{date(e.date)}</span>
              <span className="w-12 tabular-nums">{hm(e.minutes)}</span>
              <span className="flex-1 truncate text-muted">{e.note}</span>
              {e.invoice_id ? (
                <a href={`/app/invoices/${e.invoice_id}`} className="text-xs text-muted hover:text-brand">
                  invoiced
                </a>
              ) : (
                <span className="opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                  <ActionButton action={deleteTime.bind(null, e.id)} className="btn-danger px-1.5 py-0 text-xs">
                    ✕
                  </ActionButton>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

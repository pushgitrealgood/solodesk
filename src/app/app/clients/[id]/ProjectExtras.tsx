import { Timer } from "@/components/Timer";
import { Submit } from "@/components/ui";
import { RunningNote, TimeRows } from "@/components/TimeRows";
import { Reveal } from "@/components/Reveal";
import { hm, money } from "@/lib/format";
import { todayIso } from "@/lib/tax";
import type { Project, Task, TimeEntry } from "@/lib/types";
import { addTime } from "../../actions";

/** Time on a project: the timer (with a note), log time by hand, and every entry, editable. Invoicing is in the project header. */
export function TimePanel({ project, entries, tasks = [] }: { project: Project; entries: TimeEntry[]; tasks?: Task[] }) {
  const running = entries.find((e) => e.running_since);
  const total = entries.reduce((s, e) => s + e.minutes, 0);
  const notInvoiced = entries.filter((e) => !e.invoice_id && !e.running_since).reduce((s, e) => s + e.minutes, 0);
  const rate = project.hourly_rate != null ? Number(project.hourly_rate) : null;
  const logged = [...entries].filter((e) => !e.running_since).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="max-w-3xl space-y-4">
      <p className="text-sm text-muted">
        {hm(total)} h logged · {hm(notInvoiced)} h not invoiced yet
        {rate != null ? ` · ${money(rate)}/h` : ""}
        {project.quote != null && total > 0 ? ` · earning ${money(Number(project.quote) / (total / 60))}/h on the price` : ""}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Timer projectId={project.id} taskId={running?.task_id ?? undefined} runningSince={running?.running_since ?? null} baseMinutes={running?.minutes ?? 0} />
        {running ? (
          <>
            {running.task?.title && <span className="text-sm font-medium">{running.task.title}</span>}
            <RunningNote id={running.id} note={running.note} />
          </>
        ) : (
          <Reveal label="+ Log time by hand">
            <form action={addTime} className="flex flex-wrap gap-1.5">
              <input type="hidden" name="project_id" value={project.id} />
              <input name="duration" required autoFocus className="input w-20" placeholder="1:30" aria-label="Time (hours, or h:mm)" />
              <input name="date" type="date" defaultValue={todayIso()} className="input w-40" aria-label="Date" />
              {tasks.length > 0 && (
                <select name="task_id" className="input w-48" aria-label="To-do (optional)" defaultValue="">
                  <option value="">No particular to-do</option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              )}
              <input name="note" className="input min-w-40 flex-1" placeholder="What on" aria-label="What on" />
              <Submit pendingText="…">Log</Submit>
            </form>
          </Reveal>
        )}
      </div>
      <TimeRows entries={logged} />
    </div>
  );
}

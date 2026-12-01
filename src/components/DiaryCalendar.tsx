"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addReminder, deleteTask, toggleTask, updateTask } from "@/app/app/actions";
import { date } from "@/lib/format";
import type { ForOption } from "@/lib/forOptions";

export type DiaryKind = "todo" | "reminder" | "invoice" | "paid" | "approval" | "project" | "tax" | "quote";
/** `done`: a completed to-do or reminder, shown on the day it was ticked. */
export type DiaryEntry = { date: string | null; kind: DiaryKind; title: string; sub?: string; href?: string; taskId?: string; done?: boolean };

export const DOT: Record<DiaryKind, string> = { todo: "bg-ink", reminder: "bg-brand", invoice: "bg-warn", paid: "bg-good", approval: "bg-[#7c5cff]", project: "bg-[#0e7490]", tax: "bg-bad", quote: "bg-muted" };
export const KIND_LABEL: Record<DiaryKind, string> = { todo: "To-do", reminder: "Reminder", invoice: "Invoice due", paid: "Invoice paid", approval: "Approval", project: "Project due", tax: "Tax", quote: "Quote expires" };

/** A reminder: what, when (today unless you change it) and optionally which client or project it's about. */
export function ReminderForm({ options, defaultDate, onDone }: { options: ForOption[]; defaultDate: string; onDone?: () => void }) {
  const [pending, start] = useTransition();
  const groups = [...new Set(options.filter((o) => o.group).map((o) => o.group!))];
  return (
    <form
      className="space-y-1.5"
      action={(fd) =>
        start(async () => {
          await addReminder(fd);
          onDone?.();
        })
      }
    >
      <input name="title" required autoFocus className="input" placeholder="Remind me to… e.g. Chase Hartley about photos" aria-label="Reminder" />
      <div className="flex flex-wrap gap-1.5">
        <input name="due" type="date" defaultValue={defaultDate} className="input w-40" aria-label="When" />
        <select name="for" className="input min-w-0 flex-1" aria-label="Client or project (optional)" defaultValue="">
          <option value="">Not for a client</option>
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {options
                .filter((o) => o.group === g)
                .map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <button className="btn px-3" disabled={pending}>
          {pending ? "…" : "Add"}
        </button>
      </div>
    </form>
  );
}

/** The month grid. Click a day to see it, add a reminder on it, or edit its to-dos and reminders. */
export function DiaryCalendar({ cells, entries, today, options }: { cells: (string | null)[]; entries: DiaryEntry[]; today: string; options: ForOption[] }) {
  const [day, setDay] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const onDay = (d: string) => entries.filter((e) => e.date === d);

  return (
    <>
      <div className="grid grid-cols-7 border-t border-l border-line text-xs">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <div key={d} className="border-r border-b border-line bg-paper px-1.5 py-1 text-muted">
            {d}
          </div>
        ))}
        {cells.map((d, i) => {
          const list = d ? onDay(d) : [];
          return d ? (
            <button
              key={i}
              type="button"
              onClick={() => setDay(d)}
              className={`min-h-16 border-r border-b border-line p-1 text-left align-top transition hover:bg-paper sm:min-h-20 ${d === today ? "bg-brand-soft hover:bg-brand-soft" : ""}`}
              aria-label={`${date(d)}: ${list.length ? `${list.length} items` : "nothing"}. Open`}
            >
              <span className={`mb-0.5 block tabular-nums ${d === today ? "font-semibold text-brand" : "text-muted"}`}>{Number(d.slice(8))}</span>
              <span className="block space-y-0.5">
                {list.slice(0, 3).map((it, j) => (
                  <span key={j} className={`flex items-center gap-1 ${it.done ? "text-muted" : ""}`}>
                    {it.done ? <span className="shrink-0 text-[10px] leading-none text-good">✓</span> : <span className={`size-1.5 shrink-0 rounded-full ${DOT[it.kind]}`} />}
                    <span className={`hidden truncate sm:inline ${it.done ? "line-through" : ""}`}>{it.title}</span>
                  </span>
                ))}
                {list.length > 3 && <span className="block text-muted">+{list.length - 3}</span>}
              </span>
            </button>
          ) : (
            <div key={i} className="min-h-16 border-r border-b border-line bg-paper/60 sm:min-h-20" />
          );
        })}
      </div>

      <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
        {(Object.keys(DOT) as DiaryKind[]).map((k) => (
          <span key={k} className="flex items-center gap-1">
            <span className={`size-1.5 rounded-full ${DOT[k]}`} /> {KIND_LABEL[k]}
          </span>
        ))}
        <span className="flex items-center gap-1">
          <span className="text-good">✓</span> Done
        </span>
      </p>

      {day && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 p-4 pt-[12vh]" onClick={() => (setDay(null), setEditing(null))}>
          <div role="dialog" aria-label={date(day)} className="w-full max-w-md space-y-4 rounded-md bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}</h2>
              <button type="button" aria-label="Close" onClick={() => (setDay(null), setEditing(null))} className="grid size-7 place-items-center rounded text-muted hover:bg-paper">
                ✕
              </button>
            </div>
            {onDay(day).length > 0 && (
              <ul className="divide-y divide-line border-y border-line text-sm">
                {onDay(day).map((it, i) =>
                  it.taskId && editing === it.taskId ? (
                    <li key={i} className="py-2">
                      <form
                        className="space-y-1.5"
                        action={(fd) =>
                          start(async () => {
                            await updateTask(fd);
                            setEditing(null);
                          })
                        }
                      >
                        <input type="hidden" name="id" value={it.taskId} />
                        <input name="title" defaultValue={it.title} required autoFocus className="input" aria-label="Title" />
                        <div className="flex gap-1.5">
                          <input name="due" type="date" defaultValue={it.date ?? ""} className="input w-40" aria-label="Date" />
                          <button className="btn" disabled={pending}>
                            Save
                          </button>
                          <button type="button" className="btn-quiet" onClick={() => setEditing(null)}>
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="btn-danger ml-auto"
                            onClick={() => confirm("Delete this?") && start(() => deleteTask(it.taskId!).then(() => setEditing(null)))}
                          >
                            Delete
                          </button>
                        </div>
                      </form>
                    </li>
                  ) : (
                    <li key={i} className="flex items-center gap-2 py-2">
                      {it.taskId ? (
                        <input
                          type="checkbox"
                          defaultChecked={it.done}
                          className="size-4 accent-brand"
                          aria-label={`${it.done ? "Not done" : "Done"}: ${it.title}`}
                          onChange={(e) => start(() => toggleTask(it.taskId!, e.target.checked))}
                        />
                      ) : (
                        <span className={`mx-0.5 size-2 shrink-0 rounded-full ${DOT[it.kind]}`} />
                      )}
                      <span className="min-w-0 flex-1">
                        {it.href ? (
                          <Link href={it.href} className={`block truncate hover:text-brand ${it.done ? "text-muted line-through" : ""}`}>
                            {it.title}
                          </Link>
                        ) : (
                          <span className="block truncate">{it.title}</span>
                        )}
                        <span className="block truncate text-xs text-muted">{[it.done ? "Done" : KIND_LABEL[it.kind], it.sub].filter(Boolean).join(" · ")}</span>
                      </span>
                      {it.taskId && !it.done && (
                        <button type="button" onClick={() => setEditing(it.taskId!)} className="text-xs text-muted hover:text-ink">
                          Edit
                        </button>
                      )}
                    </li>
                  ),
                )}
              </ul>
            )}
            <div>
              <p className="mb-1.5 text-xs font-semibold text-muted">Add a reminder on this day</p>
              <ReminderForm options={options} defaultDate={day} onDone={() => setDay(null)} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

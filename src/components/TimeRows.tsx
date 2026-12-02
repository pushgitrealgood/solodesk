"use client";

import { useState, useTransition } from "react";
import { deleteTime, setRunningNote, updateTime } from "@/app/app/actions";
import { date, hm } from "@/lib/format";
import type { TimeEntry } from "@/lib/types";

/** Logged time as a table; each row can be edited (time, date, note) or deleted until it's invoiced. */
export function TimeRows({ entries }: { entries: TimeEntry[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  if (!entries.length) return <p className="text-sm text-muted">No time logged yet.</p>;
  return (
    <table className="tbl">
      <thead>
        <tr>
          <th>Date</th>
          <th>Time</th>
          <th>Notes</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {entries.map((e) =>
          editing === e.id ? (
            <tr key={e.id}>
              <td colSpan={4} className="py-2">
                <form
                  className="flex flex-wrap items-center gap-1.5"
                  action={(fd) =>
                    start(async () => {
                      setError("");
                      try {
                        await updateTime(fd);
                        setEditing(null);
                      } catch (err) {
                        setError(err instanceof Error ? err.message : "That didn't save");
                      }
                    })
                  }
                >
                  <input type="hidden" name="id" value={e.id} />
                  <input name="date" type="date" defaultValue={e.date} className="input w-40" aria-label="Date" />
                  <input name="duration" defaultValue={hm(e.minutes)} className="input w-20" aria-label="Time (h:mm)" />
                  <input name="note" defaultValue={e.note} autoFocus className="input min-w-48 flex-1" placeholder="What on" aria-label="Notes" />
                  <button className="btn" disabled={pending}>
                    {pending ? "Saving…" : "Save"}
                  </button>
                  <button type="button" className="btn-quiet" onClick={() => setEditing(null)}>
                    Cancel
                  </button>
                  {error && <span className="w-full text-xs text-bad">{error}</span>}
                </form>
              </td>
            </tr>
          ) : (
            <tr key={e.id} className="group">
              <td className="w-28 whitespace-nowrap text-muted">{date(e.date)}</td>
              <td className="w-16 tabular-nums">{hm(e.minutes)}</td>
              <td className="text-muted">
                {e.task?.title && <span className="mr-1.5 text-ink">{e.task.title}</span>}
                {e.note || (!e.task?.title && <span className="text-muted/60">—</span>)}
              </td>
              <td className="w-32 text-right whitespace-nowrap">
                {e.invoice_id ? (
                  <a href={`/app/invoices/${e.invoice_id}`} className="text-xs text-muted hover:text-brand">
                    invoiced
                  </a>
                ) : (
                  <span className="text-xs">
                    <button type="button" onClick={() => setEditing(e.id)} className="text-muted hover:text-ink">
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => confirm("Delete this time?") && start(() => deleteTime(e.id))}
                      className="ml-3 text-muted opacity-0 group-hover:opacity-100 hover:text-bad focus:opacity-100"
                    >
                      Delete
                    </button>
                  </span>
                )}
              </td>
            </tr>
          ),
        )}
      </tbody>
    </table>
  );
}

/** What the running timer is for; saves when you leave the box. */
export function RunningNote({ id, note }: { id: string; note: string }) {
  const [, start] = useTransition();
  return (
    <input
      defaultValue={note}
      placeholder="What are you working on?"
      aria-label="What the timer is for"
      className="input min-w-48 flex-1"
      onBlur={(e) => {
        if (e.target.value !== note) start(() => setRunningNote(id, e.target.value));
      }}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
    />
  );
}

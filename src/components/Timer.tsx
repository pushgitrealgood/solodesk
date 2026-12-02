"use client";

import { useSyncExternalStore, useTransition } from "react";
import { startTimer, stopTimer } from "@/app/app/actions";

// a one-second clock shared by every running timer on the page
const subscribe = (cb: () => void) => {
  const t = setInterval(cb, 1000);
  return () => clearInterval(t);
};
const now = () => Math.floor(Date.now() / 1000);

/**
 * Start / stop the timer for a project (or one of its to-dos, with `taskId`); while running it counts up (plus the minutes already on the entry).
 * `compact` shows just ▶ when stopped, for a to-do row.
 */
export function Timer({ projectId, taskId, runningSince, baseMinutes = 0, label, compact }: { projectId: string; taskId?: string; runningSince: string | null; baseMinutes?: number; label?: string; compact?: boolean }) {
  const [pending, start] = useTransition();
  const t = useSyncExternalStore(subscribe, now, () => 0);
  if (!runningSince) {
    return (
      <button
        type="button"
        disabled={pending}
        onClick={() => start(() => startTimer(projectId, taskId))}
        className={compact ? "btn-quiet px-1.5 py-0 text-xs" : "btn-quiet py-1"}
        title={taskId ? "Start a timer on this to-do" : "Start a timer"}
        aria-label={taskId ? "Start a timer on this to-do" : undefined}
      >
        <span className="text-go">▶</span>
        {!compact && ` ${pending ? "Starting…" : (label ?? "Start timer")}`}
      </button>
    );
  }
  const secs = t ? Math.max(0, t - Math.floor(Date.parse(runningSince) / 1000)) + baseMinutes * 60 : baseMinutes * 60;
  const clock = `${Math.floor(secs / 3600)}:${String(Math.floor((secs % 3600) / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  return (
    <button type="button" disabled={pending} onClick={() => start(() => stopTimer())} className={`btn-quiet border-go text-go tabular-nums ${compact ? "px-1.5 py-0 text-xs" : "py-1"}`} title="Stop the timer">
      ■ {pending ? "Stopping…" : clock}
      {label && <span className="max-w-32 truncate text-ink">{label}</span>}
    </button>
  );
}

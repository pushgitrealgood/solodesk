"use client";

import { useSyncExternalStore, useTransition } from "react";
import { startTimer, stopTimer } from "@/app/app/actions";

// a one-second clock shared by every running timer on the page
const subscribe = (cb: () => void) => {
  const t = setInterval(cb, 1000);
  return () => clearInterval(t);
};
const now = () => Math.floor(Date.now() / 1000);

/** Start / stop the timer for a project; while running it counts up (plus the minutes already on the entry). */
export function Timer({ projectId, runningSince, baseMinutes = 0, label }: { projectId: string; runningSince: string | null; baseMinutes?: number; label?: string }) {
  const [pending, start] = useTransition();
  const t = useSyncExternalStore(subscribe, now, () => 0);
  if (!runningSince) {
    return (
      <button type="button" disabled={pending} onClick={() => start(() => startTimer(projectId))} className="btn-quiet py-1" title="Start a timer">
        <span className="text-go">▶</span> {pending ? "Starting…" : (label ?? "Start timer")}
      </button>
    );
  }
  const secs = t ? Math.max(0, t - Math.floor(Date.parse(runningSince) / 1000)) + baseMinutes * 60 : baseMinutes * 60;
  const clock = `${Math.floor(secs / 3600)}:${String(Math.floor((secs % 3600) / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  return (
    <button type="button" disabled={pending} onClick={() => start(() => stopTimer())} className="btn-quiet border-go py-1 text-go tabular-nums" title="Stop the timer">
      ■ {pending ? "Stopping…" : clock}
      {label && <span className="max-w-32 truncate text-ink">{label}</span>}
    </button>
  );
}

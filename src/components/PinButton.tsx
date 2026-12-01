"use client";

import { useTransition } from "react";
import { togglePin } from "@/app/app/actions";

const PIN = "M15 3l6 6-3 1-4 4 1 5-2 2-4-4-5 5M9 11l4 4";

/** Pin a project to the sidebar (or unpin). `compact` is the small icon used in the sidebar itself. */
export function PinButton({ projectId, pinned, compact }: { projectId: string; pinned: boolean; compact?: boolean }) {
  const [pending, start] = useTransition();
  const icon = (
    <svg viewBox="0 0 24 24" className="size-4" fill={pinned && !compact ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PIN} />
    </svg>
  );
  if (compact)
    return (
      <button
        type="button"
        disabled={pending}
        onClick={() => start(() => togglePin(projectId))}
        aria-label="Unpin from the sidebar"
        title="Unpin"
        className="absolute right-1 grid size-7 place-items-center rounded text-muted opacity-60 hover:text-ink md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
      >
        {icon}
      </button>
    );
  return (
    <button type="button" disabled={pending} onClick={() => start(() => togglePin(projectId))} className={`btn-quiet py-1 ${pinned ? "text-brand" : ""}`} title={pinned ? "Unpin from the sidebar" : "Pin to the sidebar"}>
      {icon}
      {pinned ? "Pinned" : "Pin"}
    </button>
  );
}

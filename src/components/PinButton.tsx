"use client";

import { useTransition } from "react";
import { togglePin } from "@/app/app/actions";

/** A plain pushpin: click to pin a project to the sidebar (filled when pinned), click again to unpin. */
export function PinButton({ projectId, pinned, compact }: { projectId: string; pinned: boolean; compact?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => togglePin(projectId))}
      aria-label={pinned ? "Unpin from the sidebar" : "Pin to the sidebar"}
      aria-pressed={pinned}
      title={pinned ? "Unpin from the sidebar" : "Pin to the sidebar"}
      className={
        compact
          ? "absolute top-1/2 right-1 -translate-y-1/2 p-1 text-muted opacity-60 hover:text-ink md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
          : `p-1 transition hover:scale-110 ${pinned ? "text-brand" : "text-muted hover:text-ink"} ${pending ? "opacity-50" : ""}`
      }
    >
      <svg viewBox="0 0 24 24" className={compact ? "size-3.5" : "size-5"} fill={pinned && !compact ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 17v5" />
        <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
      </svg>
    </button>
  );
}

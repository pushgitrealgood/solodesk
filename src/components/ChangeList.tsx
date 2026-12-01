"use client";

import { useTransition } from "react";
import { resolveChange } from "@/app/app/actions";
import type { ProofComment } from "@/lib/types";
import { RichText } from "./RichText";

/** The client's requested changes for a version, as a checklist: you tick them off, the client sees the ticks. */
export function ChangeList({ items, editable }: { items: ProofComment[]; editable: boolean }) {
  const [pending, start] = useTransition();
  const done = items.filter((i) => i.resolved_at).length;
  return (
    <div className="mt-1.5 space-y-1">
      <p className="text-xs text-muted">
        {done} of {items.length} done
      </p>
      <ul className="space-y-1">
        {items.map((i) => (
          <li key={i.id} className="flex items-start gap-2">
            {editable ? (
              <input
                type="checkbox"
                defaultChecked={!!i.resolved_at}
                disabled={pending}
                onChange={(e) => start(() => resolveChange(i.id, e.target.checked))}
                className="mt-0.5 size-4 shrink-0 accent-good"
                aria-label={`Done: ${i.body}`}
              />
            ) : (
              <span className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded border text-[10px] ${i.resolved_at ? "border-good bg-good text-white" : "border-edge bg-white"}`}>{i.resolved_at ? "✓" : ""}</span>
            )}
            <span className={i.resolved_at ? "text-muted line-through" : ""}>
              <RichText text={i.body} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

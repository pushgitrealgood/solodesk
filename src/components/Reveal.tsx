"use client";

import { useState, type ReactNode } from "react";

/** A "+ Add …" button that opens its form underneath: forms stay out of the way until you need them. */
export function Reveal({ label, children, primary }: { label: ReactNode; children: ReactNode; primary?: boolean }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={`${primary ? "btn" : "btn-quiet"} py-1`}>
        {label}
      </button>
    );
  }
  return (
    <div className="relative w-full basis-full rounded-md border border-line bg-paper p-3 pr-10">
      {children}
      <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="absolute top-2 right-2 grid size-7 place-items-center rounded text-muted hover:bg-white hover:text-ink">
        ✕
      </button>
    </div>
  );
}

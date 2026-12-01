"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Logo } from "./Logo";

/** Sidebar + page. On phones the sidebar is a drawer behind a menu button, and closes when you pick something. */
export function Shell({ sidebar, bell, children }: { sidebar: ReactNode; bell?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen md:flex">
      <div className="no-print sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-paper px-2 py-2 md:hidden">
        <button type="button" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)} className="grid size-9 place-items-center rounded-md hover:bg-white">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden>
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
        <Logo href="/app" />
        <span className="ml-auto">{bell}</span>
        <Link href="/app/clients" className="btn-quiet py-1">
          Clients
        </Link>
      </div>

      {open && <div className="fixed inset-0 z-40 bg-black/30 md:hidden" onClick={() => setOpen(false)} aria-hidden />}

      <aside
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setOpen(false);
        }}
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-[85vw] max-w-80 flex-col bg-paper px-3 py-4 shadow-xl transition-transform duration-200 md:sticky md:top-0 md:z-auto md:h-screen md:w-60 md:max-w-none md:translate-x-0 md:shrink-0 md:border-r md:border-line md:shadow-none ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="absolute top-3 right-3 grid size-8 place-items-center rounded-md text-muted hover:bg-white md:hidden">
          ✕
        </button>
        {sidebar}
      </aside>

      <main className="min-w-0 flex-1 px-4 py-5 md:px-8 md:py-6">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}

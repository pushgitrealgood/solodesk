"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { clearActivity, getActivity, markActivitySeen } from "@/app/app/actions";
import type { ActivityItem, DueItem } from "@/lib/activity";
import { relDays } from "@/lib/format";

const TONE = { good: "bg-good", bad: "bg-bad", brand: "bg-brand", muted: "bg-muted" };

/** The bell: client activity since you last looked (numbered), and what's due today or overdue. Opening it marks the activity as seen. */
type Data = { items: ActivityItem[]; due: DueItem[]; seenAt: string | null; clearedAt: string | null };

export function Bell() {
  // loaded after the page appears (and again as you move around), so it never slows a page down
  const [data, setData] = useState<Data | null>(null);
  const path = usePathname();
  useEffect(() => {
    let live = true;
    getActivity()
      .then((d) => live && setData(d))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [path]);
  const { due, seenAt, clearedAt } = data ?? { due: [], seenAt: null, clearedAt: null };
  const items = (data?.items ?? []).filter((i) => !clearedAt || i.at > clearedAt);
  const [open, setOpen] = useState(false);
  const [, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const isNew = (i: ActivityItem) => !seenAt || i.at > seenAt;
  const unread = items.filter(isNew).length;
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-label={`Activity${unread ? `, ${unread} new` : ""}`}
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          if (!open && unread) {
            setData((d) => (d ? { ...d, seenAt: new Date().toISOString() } : d));
            start(() => markActivitySeen());
          }
        }}
        className="relative grid size-8 place-items-center rounded-md text-muted hover:bg-white hover:text-ink"
      >
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-semibold text-white">{unread > 9 ? "9+" : unread}</span>
        ) : (
          due.length > 0 && <span className="absolute top-1 right-1 size-2 rounded-full bg-bad" />
        )}
      </button>
      {open && (
        <div className="absolute top-full right-0 z-50 mt-1 max-h-[70vh] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto rounded-md border border-line bg-white text-sm shadow-xl md:right-auto md:left-0">
          {due.length > 0 && (
            <div className="border-b border-line p-3">
              <p className="mb-1.5 text-xs font-semibold text-bad">Needs doing</p>
              <ul className="space-y-1.5">
                {due.map((d, i) => (
                  <li key={i}>
                    <Link href={d.href} onClick={() => setOpen(false)} className="flex gap-2 hover:text-brand">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{d.text}</span>
                        <span className="block truncate text-xs text-muted">{d.sub}</span>
                      </span>
                      <span className="shrink-0 text-xs text-bad">{relDays(d.date)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <p className="text-xs font-semibold text-muted">From your clients</p>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setData((d) => (d ? { ...d, clearedAt: new Date().toISOString() } : d));
                    start(() => clearActivity());
                  }}
                  className="text-xs text-muted hover:text-ink"
                >
                  Clear
                </button>
              )}
            </div>
            {items.length ? (
              <ul className="space-y-2">
                {items.map((it, i) => (
                  <li key={i}>
                    <Link href={it.href} onClick={() => setOpen(false)} className="flex gap-2 hover:text-brand">
                      <span className={`mt-1.5 size-2 shrink-0 rounded-full ${TONE[it.tone]} ${isNew(it) ? "" : "opacity-30"}`} />
                      <span className="min-w-0 flex-1">
                        <span className={`block ${isNew(it) ? "font-medium" : ""}`}>{it.text}</span>
                        <span className="block truncate text-xs text-muted">
                          {it.sub} · {relDays(it.at.slice(0, 10))}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">{clearedAt ? "All clear." : "Nothing in the last 30 days."}</p>
            )}
          </div>
          <Link href="/app/diary" onClick={() => setOpen(false)} className="block border-t border-line px-3 py-2 text-center text-xs text-muted hover:text-ink">
            Open the diary
          </Link>
        </div>
      )}
    </div>
  );
}

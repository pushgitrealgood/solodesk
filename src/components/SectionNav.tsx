"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { savePrefs } from "@/app/app/actions";
import type { SectionDef } from "@/lib/sections";
import { Icon } from "./Icon";

/**
 * The overview pages in the sidebar: drag ⋮⋮ to reorder (mouse or touch), the eye to take one off the menu and Home (back in Settings → Menu).
 * Order and hidden pages are saved to the account.
 */
export function SectionNav({ scope, sections, hidden: initialHidden, paths, match }: { scope: "overview" | "client"; sections: SectionDef[]; hidden: string[]; paths: Record<string, string>; match: Record<string, string[]> }) {
  const [order, setOrder] = useState(sections.map((s) => s.id));
  const [hidden, setHidden] = useState(initialHidden);
  const [dragging, setDragging] = useState<string | null>(null);
  const [, start] = useTransition();
  const list = useRef<HTMLUListElement>(null);
  const label = (id: string) => sections.find((s) => s.id === id)?.label ?? id;
  const shownIds = order.filter((id) => !hidden.includes(id));
  const path = usePathname();
  const active = shownIds.find((id) => (match[id] ?? []).some((m) => path.startsWith(m))) ?? null;

  const save = (o: string[], h: string[]) => start(() => savePrefs(scope, o, h));

  const onPointerDown = (id: string) => (e: React.PointerEvent) => {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDragging(id);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging || !list.current) return;
    const items = [...list.current.querySelectorAll<HTMLElement>("[data-id]")];
    const over = items.find((el) => {
      const r = el.getBoundingClientRect();
      return e.clientY >= r.top && e.clientY <= r.bottom;
    });
    const overId = over?.dataset.id;
    if (!overId || overId === dragging) return;
    setOrder((o) => {
      const next = o.filter((x) => x !== dragging);
      next.splice(next.indexOf(overId) + (o.indexOf(overId) > o.indexOf(dragging) ? 1 : 0), 0, dragging);
      return next;
    });
  };
  const onPointerUp = () => {
    if (!dragging) return;
    setDragging(null);
    save(order, hidden);
  };
  const toggle = (id: string) => {
    const h = hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id];
    setHidden(h);
    save(order, h);
  };

  return (
    <div className="space-y-0.5">
      <ul ref={list} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} className="space-y-px">
        {shownIds.map((id) => (
          <li key={id} data-id={id} className={`group relative flex items-center rounded-md ${dragging === id ? "bg-white shadow-[0_0_0_1px_var(--color-edge)]" : ""}`}>
            <button
              type="button"
              aria-label={`Drag to move ${label(id)}`}
              onPointerDown={onPointerDown(id)}
              className="absolute top-1/2 -left-3 -translate-y-1/2 cursor-grab touch-none px-0.5 text-xs text-muted/50 group-hover:text-muted active:cursor-grabbing md:opacity-0 md:group-hover:opacity-100"
            >
              ⋮⋮
            </button>
            <Link
              href={paths[id]}
              className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-md px-2.5 py-2 text-[15px] md:py-1.5 md:text-sm ${active === id ? "bg-white font-semibold text-ink shadow-[0_0_0_1px_var(--color-line)]" : "text-muted hover:bg-white/70 hover:text-ink"}`}
            >
              <Icon name={id === "money" ? "money" : id} className={`size-4 shrink-0 ${active === id ? "text-brand" : ""}`} />
              <span className="truncate">{label(id)}</span>
            </Link>
            <button
              type="button"
              onClick={() => toggle(id)}
              aria-label={`Hide ${label(id)}`}
              title="Hide from the menu (bring it back in Settings)"
              className="absolute right-1 grid size-7 place-items-center rounded text-muted opacity-60 hover:text-ink md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12" />
                <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

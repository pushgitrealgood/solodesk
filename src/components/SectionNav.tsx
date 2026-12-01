"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { savePrefs } from "@/app/app/actions";
import type { SectionDef } from "@/lib/sections";

/** The section in view (for highlighting the sidebar link as the page scrolls). */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join(",");
  useEffect(() => {
    const els = key
      .split(",")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    if (!els.length) return;
    const visible = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.set(e.target.id, e.boundingClientRect.top);
          else visible.delete(e.target.id);
        }
        const top = [...visible.entries()].sort((a, b) => a[1] - b[1])[0];
        if (top) setActive(top[0]);
      },
      { rootMargin: "-15% 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [key]);
  return active;
}

/**
 * A page's sections in the sidebar: click to jump, drag ⋮⋮ to reorder (mouse or touch), eye to hide.
 * Order and hidden sections are saved to the account, so the page follows.
 */
export function SectionNav({ scope, sections, hidden: initialHidden, base = "", onPage }: { scope: "overview" | "client"; sections: SectionDef[]; hidden: string[]; base?: string; onPage: boolean }) {
  const [order, setOrder] = useState(sections.map((s) => s.id));
  const [hidden, setHidden] = useState(initialHidden);
  const [dragging, setDragging] = useState<string | null>(null);
  const [showHidden, setShowHidden] = useState(false);
  const [, start] = useTransition();
  const list = useRef<HTMLUListElement>(null);
  const label = (id: string) => sections.find((s) => s.id === id)?.label ?? id;
  const shownIds = order.filter((id) => !hidden.includes(id));
  const active = useActiveSection(onPage ? shownIds : []);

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
          <li key={id} data-id={id} className={`group flex items-center rounded-md ${dragging === id ? "bg-white shadow-[0_0_0_1px_var(--color-edge)]" : ""}`}>
            <button
              type="button"
              aria-label={`Drag to move ${label(id)}`}
              onPointerDown={onPointerDown(id)}
              className="cursor-grab touch-none px-1 py-1.5 text-muted/50 opacity-100 group-hover:text-muted active:cursor-grabbing md:opacity-0 md:group-hover:opacity-100"
            >
              ⋮⋮
            </button>
            <Link
              href={`${base}#${id}`}
              className={`min-w-0 flex-1 truncate rounded py-1.5 pr-1 text-[15px] md:py-1 md:text-sm ${active === id ? "font-semibold text-ink" : "text-muted hover:text-ink"}`}
            >
              {active === id && <span className="mr-1.5 inline-block size-1.5 -translate-y-px rounded-full bg-brand align-middle" />}
              {label(id)}
            </Link>
            <button
              type="button"
              onClick={() => toggle(id)}
              aria-label={`Hide ${label(id)}`}
              title="Hide this section"
              className="px-1.5 py-1 text-xs text-muted opacity-60 hover:text-ink md:opacity-0 md:group-hover:opacity-100"
            >
              hide
            </button>
          </li>
        ))}
      </ul>
      {hidden.length > 0 && (
        <div className="pl-6 text-xs">
          <button type="button" onClick={() => setShowHidden(!showHidden)} className="text-muted hover:text-ink">
            {showHidden ? "Hide list" : `${hidden.length} hidden`}
          </button>
          {showHidden && (
            <ul className="mt-1 space-y-0.5">
              {hidden.map((id) => (
                <li key={id} className="flex items-center gap-2 text-muted">
                  <span className="truncate">{label(id)}</span>
                  <button type="button" onClick={() => toggle(id)} className="ml-auto text-brand hover:underline">
                    show
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

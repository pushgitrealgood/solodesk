"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";

/** Inside <SectionPage>, a Section renders as the page itself: a page heading, always open. */
const PageMode = createContext<false | { hideTitle: boolean; sub: boolean }>(false);
/** `sub`: several sections share the page, each with a smaller heading. */
export const SectionPage = ({ children, hideTitle = false, sub = false }: { children: ReactNode; hideTitle?: boolean; sub?: boolean }) => (
  <PageMode.Provider value={{ hideTitle, sub }}>{children}</PageMode.Provider>
);

// open / closed is remembered per section in this browser (falls back to the default when storage is unavailable)
const EVENT = "sd-section";
const keyFor = (id: string) => `sd:section:${id}`;
const read = (id: string) => {
  try {
    return localStorage.getItem(keyFor(id));
  } catch {
    return null;
  }
};
const write = (id: string, open: boolean) => {
  try {
    localStorage.setItem(keyFor(id), open ? "1" : "0");
  } catch {}
  window.dispatchEvent(new Event(EVENT));
};
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};

/** A page section with a clear header that collapses. `meta` is a one-line summary that stays visible when closed. */
export function Section({
  id,
  title,
  meta,
  actions,
  defaultOpen = true,
  children,
}: {
  id: string;
  title: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const page = useContext(PageMode);
  const stored = useSyncExternalStore(subscribe, () => read(id), () => null);
  const open = stored == null ? defaultOpen : stored === "1";

  // a link to #id (sidebar jump links) opens the section
  useEffect(() => {
    const check = () => {
      if (window.location.hash === `#${id}`) write(id, true);
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, [id]);

  if (page) {
    return (
      <section id={id} className={page.sub ? "space-y-3 border-t border-line pt-5 first:border-t-0 first:pt-0" : "space-y-5"}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="mr-auto min-w-0">
            {!page.hideTitle && (page.sub ? <h2 className="text-base font-semibold">{title}</h2> : <h1 className="h1">{title}</h1>)}
            {meta && <p className={page.hideTitle ? "font-medium" : "text-sm text-muted"}>{meta}</p>}
          </div>
          {actions}
        </div>
        <div className="space-y-4">{children}</div>
      </section>
    );
  }

  return (
    <section id={id} className="scroll-mt-16 border-t border-line pt-4 md:scroll-mt-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" aria-expanded={open} aria-controls={`${id}-body`} onClick={() => write(id, !open)} className="group flex min-w-0 flex-1 items-baseline gap-2 text-left">
          <svg viewBox="0 0 16 16" className={`size-3.5 shrink-0 self-center text-muted transition-transform group-hover:text-ink ${open ? "rotate-90" : ""}`} aria-hidden>
            <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <h2 className="shrink-0 text-base font-semibold">{title}</h2>
          {meta && <span className="min-w-0 truncate text-sm text-muted">{meta}</span>}
        </button>
        {open && actions}
      </div>
      <div id={`${id}-body`} hidden={!open} className="mt-4 space-y-4">
        {children}
      </div>
    </section>
  );
}

"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** Long messages are cut to a few lines with "Show more". */
export function Clamp({ children, lines = 6 }: { children: ReactNode; lines?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el) setLong(el.scrollHeight > el.clientHeight + 2);
  }, []);
  return (
    <div>
      <div ref={ref} style={open ? undefined : { display: "-webkit-box", WebkitLineClamp: lines, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
        {children}
      </div>
      {(long || open) && (
        <button type="button" onClick={() => setOpen(!open)} className="mt-1 text-xs font-medium text-brand hover:underline">
          {open ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
}

/** A scrolling conversation that opens at the newest message. */
export function ScrollToEnd({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    // again once long messages have been cut to size
    const t = setTimeout(() => (el.scrollTop = el.scrollHeight), 50);
    return () => clearTimeout(t);
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

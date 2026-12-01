"use client";

import { useRef } from "react";

/** A message box with a small toolbar: bold, italic, bullet list, link. Writes simple markup that RichText shows formatted. */
export function RichTextarea({ name, placeholder, rows = 3, required, label }: { name: string; placeholder?: string; rows?: number; required?: boolean; label: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const wrap = (before: string, after = before, fallback = "text") => {
    const t = ref.current!;
    const { selectionStart: a, selectionEnd: b, value } = t;
    const inner = value.slice(a, b) || fallback;
    t.setRangeText(`${before}${inner}${after}`, a, b, "select");
    t.setSelectionRange(a + before.length, a + before.length + inner.length);
    t.focus();
  };
  const bullets = () => {
    const t = ref.current!;
    const { selectionStart: a, selectionEnd: b, value } = t;
    const lineStart = value.lastIndexOf("\n", a - 1) + 1;
    const chunk = value.slice(lineStart, b) || "";
    const listed = chunk
      .split("\n")
      .map((l) => (/^\s*[-*•]\s/.test(l) ? l : `- ${l}`))
      .join("\n");
    t.setRangeText(listed, lineStart, Math.max(b, lineStart), "end");
    t.focus();
  };
  const link = () => {
    const url = prompt("Link address (https://…)");
    if (url && /^https?:\/\//.test(url)) wrap("[", `](${url})`, "link text");
  };
  const btn = "grid h-7 min-w-7 place-items-center rounded px-1.5 text-sm text-muted hover:bg-white hover:text-ink";
  return (
    <div className="rounded-md border border-edge bg-white focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
      <div className="flex gap-0.5 border-b border-line bg-paper px-1 py-0.5" role="toolbar" aria-label="Formatting">
        <button type="button" className={`${btn} font-bold`} onClick={() => wrap("**")} title="Bold" aria-label="Bold">
          B
        </button>
        <button type="button" className={`${btn} italic`} onClick={() => wrap("_")} title="Italic" aria-label="Italic">
          I
        </button>
        <button type="button" className={btn} onClick={bullets} title="Bullet list" aria-label="Bullet list">
          • List
        </button>
        <button type="button" className={btn} onClick={link} title="Link" aria-label="Link">
          Link
        </button>
      </div>
      <textarea
        ref={ref}
        name={name}
        rows={rows}
        required={required}
        placeholder={placeholder}
        aria-label={label}
        className="block w-full resize-y rounded-b-md px-2.5 py-1.5 text-sm outline-none placeholder:text-muted/60"
        onKeyDown={(e) => {
          if (!(e.metaKey || e.ctrlKey) || (e.key !== "b" && e.key !== "i")) return;
          e.preventDefault();
          wrap(e.key === "b" ? "**" : "_");
        }}
      />
    </div>
  );
}

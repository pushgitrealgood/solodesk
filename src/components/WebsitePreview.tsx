"use client";

import { useState } from "react";

const SIZES = { desktop: { label: "Desktop", w: "100%" }, tablet: { label: "Tablet", w: "768px" }, phone: { label: "Phone", w: "390px" } } as const;

/** A website (staging or live) inside the page at desktop / tablet / phone widths, with a way out when the site blocks previews. */
export function WebsitePreview({ url, title, tall }: { url: string; title: string; tall?: boolean }) {
  const [size, setSize] = useState<keyof typeof SIZES>("desktop");
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <nav className="seg" aria-label="Preview size">
          {(Object.keys(SIZES) as (keyof typeof SIZES)[]).map((k) => (
            <button key={k} type="button" onClick={() => setSize(k)} aria-current={size === k ? "true" : undefined}>
              {SIZES[k].label}
            </button>
          ))}
        </nav>
        <a href={url} target="_blank" rel="noreferrer" className="btn-quiet py-1">
          Open the site ↗
        </a>
        <span className="min-w-0 truncate text-xs text-muted">{url.replace(/^https?:\/\//, "")}</span>
      </div>
      <div className="overflow-x-auto rounded-md border border-line bg-paper p-2">
        <iframe
          src={url}
          title={title}
          className={`mx-auto block rounded border border-line bg-white ${tall ? "h-[36rem]" : "h-96"}`}
          style={{ width: SIZES[size].w, maxWidth: "100%" }}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          loading="lazy"
        />
      </div>
      <p className="text-xs text-muted">If the preview stays blank, the site doesn&apos;t allow being shown inside other pages: use Open the site.</p>
    </div>
  );
}

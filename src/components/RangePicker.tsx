"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { RANGE_LABELS, type RangeKey } from "@/lib/range";

/** This week / month / quarter / tax year, the one before, or custom dates. `fallback` is the page's default (left out of the URL). */
export function RangePicker({ value, from, to, base = "/app", fallback = "ty" }: { value: RangeKey; from: string; to: string; base?: string; fallback?: RangeKey }) {
  const router = useRouter();
  const sp = useSearchParams();
  const withRange = (range: Record<string, string>) => {
    const next = new URLSearchParams(sp.toString());
    for (const k of ["range", "from", "to", "year"]) next.delete(k);
    for (const [k, v] of Object.entries(range)) next.set(k, v);
    return `${base}${next.toString() ? `?${next}` : ""}`;
  };
  const [custom, setCustom] = useState(value === "custom");
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label="Period"
        className="input w-44"
        value={custom ? "custom" : value}
        onChange={(e) => {
          const v = e.target.value as RangeKey;
          if (v === "custom") setCustom(true);
          else {
            setCustom(false);
            router.push(withRange(v === fallback ? {} : { range: v }));
          }
        }}
      >
        {(Object.keys(RANGE_LABELS) as RangeKey[]).map((k) => (
          <option key={k} value={k}>
            {RANGE_LABELS[k]}
          </option>
        ))}
      </select>
      {custom && (
        <form
          className="flex flex-wrap items-center gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            router.push(withRange({ range: "custom", from: String(fd.get("from")), to: String(fd.get("to")) }));
          }}
        >
          <input name="from" type="date" required defaultValue={from} className="input w-40" aria-label="From" />
          <span className="text-muted">to</span>
          <input name="to" type="date" required defaultValue={to} className="input w-40" aria-label="To" />
          <button className="btn-quiet">Show</button>
        </form>
      )}
    </div>
  );
}

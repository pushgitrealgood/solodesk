"use client";

import { useState } from "react";
import type { InvoiceItem } from "@/lib/types";

const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

/** Editable invoice lines (submitted as item_description / item_quantity / item_unit_price lists). */
export function InvoiceItems({ initial }: { initial: InvoiceItem[] }) {
  const [rows, setRows] = useState(() =>
    (initial.length ? initial : [{ description: "", quantity: 1, unit_price: 0 }]).map((r, i) => ({ ...r, key: i })),
  );
  const [nextKey, setNextKey] = useState(rows.length);
  const update = (key: number, patch: Partial<InvoiceItem>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const total = rows.reduce((s, r) => s + (Number(r.quantity) || 0) * (Number(r.unit_price) || 0), 0);

  return (
    <div className="space-y-2">
      <div className="hidden grid-cols-[1fr_5rem_7rem_2rem] gap-2 sm:grid">
        <span className="label">Description</span>
        <span className="label">Qty</span>
        <span className="label">Price (£)</span>
      </div>
      {rows.map((r) => (
        <div key={r.key} className="grid grid-cols-[1fr_4rem_6rem_2rem] gap-2 sm:grid-cols-[1fr_5rem_7rem_2rem]">
          <input name="item_description" className="input" value={r.description} onChange={(e) => update(r.key, { description: e.target.value })} placeholder="What it's for" aria-label="Description" />
          <input name="item_quantity" inputMode="decimal" className="input" value={r.quantity} onChange={(e) => update(r.key, { quantity: e.target.value as unknown as number })} aria-label="Quantity" />
          <input name="item_unit_price" inputMode="decimal" className="input" value={r.unit_price} onChange={(e) => update(r.key, { unit_price: e.target.value as unknown as number })} aria-label="Price" />
          <button type="button" className="btn-danger px-0" aria-label="Remove line" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}>
            ✕
          </button>
        </div>
      ))}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          className="btn-quiet py-1.5"
          onClick={() => {
            setRows((rs) => [...rs, { description: "", quantity: 1, unit_price: 0, key: nextKey }]);
            setNextKey((k) => k + 1);
          }}
        >
          + Add a line
        </button>
        <p className="text-sm">
          Total <strong className="text-lg">{gbp.format(total)}</strong>
        </p>
      </div>
    </div>
  );
}

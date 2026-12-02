"use client";

import { useState } from "react";
import type { InvoiceItem } from "@/lib/types";
import { InvoiceItems } from "./InvoiceItems";

const MODES = [
  ["fixed", "Fixed price", "One agreed price for the whole project."],
  ["items", "Itemised", "Line items that add up, e.g. Logo £400 + Guidelines £300. They become the invoice lines."],
  ["hourly", "Hourly", "Charged by the hour: rate × time logged. Invoice the hours from Create invoice."],
] as const;

/** How a project is priced, and the matching inputs. */
export function PricingFields({ pricing, quote, rate, items }: { pricing: "fixed" | "items" | "hourly"; quote: number | null; rate: number | null; items: InvoiceItem[] }) {
  const [mode, setMode] = useState(pricing);
  return (
    <div className="space-y-3 sm:col-span-2">
      <input type="hidden" name="pricing" value={mode} />
      <div>
        <span className="label">Pricing</span>
        <nav className="seg" aria-label="Pricing">
          {MODES.map(([k, label]) => (
            <button key={k} type="button" onClick={() => setMode(k)} aria-current={mode === k ? "true" : undefined}>
              {label}
            </button>
          ))}
        </nav>
        <p className="mt-1 text-xs text-muted">{MODES.find((m) => m[0] === mode)![2]}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {mode === "fixed" && (
          <label>
            <span className="label">Price (£)</span>
            <input name="quote" inputMode="decimal" className="input" defaultValue={quote ?? ""} />
          </label>
        )}
        <label>
          <span className="label">{mode === "hourly" ? "Hourly rate (£)" : "Hourly rate for extra time (£, optional)"}</span>
          <input name="hourly_rate" inputMode="decimal" className="input" defaultValue={rate ?? ""} required={mode === "hourly"} />
        </label>
      </div>
      {mode === "items" && (
        <div>
          <span className="label">Items</span>
          <InvoiceItems initial={items} />
        </div>
      )}
      {mode !== "fixed" && <input type="hidden" name="quote" value={quote ?? ""} />}
    </div>
  );
}

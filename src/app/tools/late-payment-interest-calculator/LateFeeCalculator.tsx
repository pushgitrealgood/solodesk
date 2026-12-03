"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "@/components/Analytics";
import { money } from "@/lib/format";
import { lateFee } from "@/lib/latefee";

const iso = (d: Date) => d.toISOString().slice(0, 10);

export function LateFeeCalculator({ fallbackRate, today }: { fallbackRate: number; today: string }) {
  const [amount, setAmount] = useState("1200");
  const [due, setDue] = useState(iso(new Date(Date.parse(today) - 45 * 86_400_000)));
  const [paid, setPaid] = useState(today);
  const total = Number(amount.replace(/[£,\s]/g, ""));
  const valid = total > 0 && /^\d{4}-\d{2}-\d{2}$/.test(due) && /^\d{4}-\d{2}-\d{2}$/.test(paid);
  const r = useMemo(() => (valid ? lateFee(total, due, paid, fallbackRate) : null), [valid, total, due, paid, fallbackRate]);
  const sent = useRef(false);
  useEffect(() => {
    if (!r || sent.current) return;
    const t = setTimeout(() => {
      sent.current = true;
      track("calculator_used", { tool: "late_payment" });
    }, 2500);
    return () => clearTimeout(t);
  }, [r]);

  return (
    <div className="grid gap-8 rounded-md border border-line p-5 sm:p-7 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="space-y-3">
        <label className="block">
          <span className="label">Invoice total (£)</span>
          <input className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} aria-describedby="amount-hint" />
          <span id="amount-hint" className="mt-1 block text-xs text-muted">
            Including VAT if you charged it.
          </span>
        </label>
        <label className="block">
          <span className="label">Payment was due on</span>
          <input className="input" type="date" value={due} max={paid} onChange={(e) => setDue(e.target.value)} />
        </label>
        <label className="block">
          <span className="label">Paid on (or today, if still unpaid)</span>
          <input className="input" type="date" value={paid} min={due} onChange={(e) => setPaid(e.target.value)} />
        </label>
      </div>
      <div aria-live="polite" className="space-y-2">
        {!r ? (
          <p className="text-sm text-muted">Enter the invoice total and dates.</p>
        ) : r.days === 0 ? (
          <p className="text-sm text-muted">It isn&apos;t overdue yet, so there&apos;s nothing to add.</p>
        ) : (
          <>
            <p className="text-sm text-muted">You can claim</p>
            <p className="text-4xl font-semibold tracking-tight text-brand">{money(r.total)}</p>
            <dl className="divide-y divide-line rounded-md border border-line text-sm">
              {[
                ["Days overdue", String(r.days)],
                ["Interest rate", `${r.rate}% a year (${r.base}% reference rate + 8%)`],
                ["Interest per day", money(r.daily)],
                ["Interest so far", money(r.interest)],
                ["Fixed compensation", money(r.fixed)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 px-3 py-2">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-muted">Business-to-business invoices only. An estimate to help you, not legal advice.</p>
          </>
        )}
      </div>
    </div>
  );
}

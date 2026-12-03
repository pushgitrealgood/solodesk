"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "@/components/Analytics";
import { money } from "@/lib/format";
import { estimateTax, RATES, STUDENT_LOAN_PLANS, type StudentLoanPlan } from "@/lib/tax";

const num = (s: string) => Math.max(0, Number(s.replace(/[£,\s]/g, "")) || 0);

export function TaxCalculator() {
  const [income, setIncome] = useState("40000");
  const [expenses, setExpenses] = useState("4000");
  const [loan, setLoan] = useState<StudentLoanPlan | "">("");
  const inc = num(income);
  const exp = num(expenses);
  const allowanceBetter = exp < RATES.tradingAllowance && inc > 0;
  const profit = Math.max(0, inc - (allowanceBetter ? Math.min(RATES.tradingAllowance, inc) : exp));
  const r = useMemo(() => estimateTax(profit, loan || null), [profit, loan]);
  const putAside = inc > 0 ? r.total / inc : 0;
  const sent = useRef(false);
  useEffect(() => {
    if (!inc || sent.current) return;
    const t = setTimeout(() => {
      sent.current = true;
      track("calculator_used", { tool: "self_employed_tax" });
    }, 2500);
    return () => clearTimeout(t);
  }, [inc, exp, loan]);

  const rows: [string, string][] = [
    ["Profit", money(r.profit)],
    ["Personal allowance", money(r.personalAllowance)],
    ["Income tax", money(r.incomeTax)],
    ["Class 4 National Insurance", money(r.class4)],
    ...(loan ? ([["Student loan", money(r.studentLoan)]] as [string, string][]) : []),
    ["Total for the year", money(r.total)],
  ];

  return (
    <div className="grid gap-8 rounded-md border border-line p-5 sm:p-7 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="space-y-3">
        <label className="block">
          <span className="label">Self-employed income for the year (£)</span>
          <input className="input" inputMode="decimal" value={income} onChange={(e) => setIncome(e.target.value)} />
        </label>
        <label className="block">
          <span className="label">Business expenses (£)</span>
          <input className="input" inputMode="decimal" value={expenses} onChange={(e) => setExpenses(e.target.value)} />
          {allowanceBetter && <span className="mt-1 block text-xs text-good">Using the £1,000 trading allowance instead, as it&apos;s higher.</span>}
        </label>
        <label className="block">
          <span className="label">Student loan</span>
          <select className="input" value={loan} onChange={(e) => setLoan(e.target.value as StudentLoanPlan | "")}>
            <option value="">None</option>
            {(Object.keys(STUDENT_LOAN_PLANS) as StudentLoanPlan[]).map((k) => (
              <option key={k} value={k}>
                {STUDENT_LOAN_PLANS[k].label}
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs text-muted">
          {RATES.label} rates for England, Wales and Northern Ireland. Scotland has different income tax bands. Only self-employed income is counted: a salary or
          other income on top would put more in higher bands.
        </p>
      </div>
      <div aria-live="polite" className="space-y-2">
        <p className="text-sm text-muted">Put aside</p>
        <p className="text-4xl font-semibold tracking-tight text-brand">{Math.round(putAside * 100)}%</p>
        <p className="text-sm text-muted">
          of what you earn, about <strong className="text-ink">{money(r.total / 12)}</strong> a month.
        </p>
        <dl className="divide-y divide-line rounded-md border border-line text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 px-3 py-2">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        {r.paymentOnAccount > 0 && (
          <p className="text-xs text-muted">
            You&apos;d also make payments on account towards next year: about {money(r.paymentOnAccount)} each on 31 January and 31 July.
          </p>
        )}
      </div>
    </div>
  );
}

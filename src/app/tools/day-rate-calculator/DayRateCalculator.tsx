"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "@/components/Analytics";
import { dayRate } from "@/lib/dayrate";
import { money0 } from "@/lib/format";
import { STUDENT_LOAN_PLANS, type StudentLoanPlan } from "@/lib/tax";

const num = (s: string) => Number(s.replace(/[£,%\s]/g, ""));

export function DayRateCalculator() {
  const [takeHome, setTakeHome] = useState("35000");
  const [expenses, setExpenses] = useState("3000");
  const [weeksOff, setWeeksOff] = useState("7");
  const [days, setDays] = useState("5");
  const [billable, setBillable] = useState("70");
  const [loan, setLoan] = useState<StudentLoanPlan | "">("");
  const valid = num(takeHome) > 0 && num(days) > 0 && num(days) <= 7 && num(weeksOff) >= 0 && num(weeksOff) < 52 && num(billable) > 0 && num(billable) <= 100;
  const r = useMemo(
    () => (valid ? dayRate({ takeHome: num(takeHome), expenses: num(expenses) || 0, weeksOff: num(weeksOff), daysPerWeek: num(days), billable: num(billable) / 100, studentLoan: loan || null }) : null),
    [valid, takeHome, expenses, weeksOff, days, billable, loan],
  );
  const sent = useRef(false);
  useEffect(() => {
    if (!r || sent.current) return;
    const t = setTimeout(() => {
      sent.current = true;
      track("calculator_used", { tool: "day_rate" });
    }, 2500);
    return () => clearTimeout(t);
  }, [r]);

  const field = (label: string, value: string, set: (v: string) => void, hint?: string) => (
    <label className="block">
      <span className="label">{label}</span>
      <input className="input" inputMode="decimal" value={value} onChange={(e) => set(e.target.value)} />
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );

  return (
    <div className="grid gap-8 rounded-md border border-line p-5 sm:p-7 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="space-y-3">
        {field("Take-home pay you want a year (£)", takeHome, setTakeHome, "After income tax and National Insurance.")}
        {field("Business costs a year (£)", expenses, setExpenses, "Software, equipment, insurance, accountant, travel.")}
        {field("Weeks off a year", weeksOff, setWeeksOff, "Holidays, bank holidays and a week or so for being ill.")}
        {field("Days you work a week", days, setDays)}
        {field("Time you can bill (%)", billable, setBillable, "The rest goes on admin, finding work and quiet spells. 60–75% is typical.")}
        <label className="block">
          <span className="label">Student loan</span>
          <select className="input" value={loan} onChange={(e) => setLoan(e.target.value as StudentLoanPlan | "")}>
            <option value="">None</option>
            {Object.entries(STUDENT_LOAN_PLANS).map(([k, p]) => (
              <option key={k} value={k}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div aria-live="polite" className="space-y-2">
        {!r ? (
          <p className="text-sm text-muted">Enter your figures.</p>
        ) : r.billableDays === 0 ? (
          <p className="text-sm text-muted">That leaves no days to bill.</p>
        ) : (
          <>
            <p className="text-sm text-muted">Charge at least</p>
            <p className="text-4xl font-semibold tracking-tight text-brand">
              {money0(r.dayRate)} <span className="text-lg font-normal text-muted">a day</span>
            </p>
            <p className="text-sm text-muted">
              About {money0(r.hourly)} an hour. A round figure to quote: {money0(r.quoteRate)} a day.
            </p>
            <dl className="divide-y divide-line rounded-md border border-line text-sm">
              {[
                ["Days you can bill a year", `${r.billableDays} of ${r.workingDays} working days`],
                ["Income you need", money0(r.income)],
                ["Business costs", money0(r.income - r.profit)],
                ["Profit", money0(r.profit)],
                ["Income tax", money0(r.tax.incomeTax)],
                ["Class 4 National Insurance", money0(r.tax.class4)],
                ...(r.tax.studentLoan ? [["Student loan", money0(r.tax.studentLoan)]] : []),
                ["Take-home", money0(r.profit - r.tax.total)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 px-3 py-2">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-muted">Before any VAT. Doesn&apos;t include pension contributions. An estimate, not financial advice.</p>
          </>
        )}
      </div>
    </div>
  );
}

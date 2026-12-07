import { estimateTax, type StudentLoanPlan } from "./tax";

/**
 * Day rate calculator: works back from the take-home pay you want (after income tax, Class 4 NI and student loan) to the
 * profit, then the income, you need, spread over the days you can actually bill.
 */
export interface DayRateInput {
  /** Take-home pay a year after tax (£). */
  takeHome: number;
  /** Business costs a year (£): software, equipment, insurance, accountant… */
  expenses: number;
  /** Weeks a year you won't work: holidays, bank holidays, sick days, training. */
  weeksOff: number;
  /** Working days a week. */
  daysPerWeek: number;
  /** Share of working time you can bill (the rest goes on admin, sales and quiet spells), 0–1. */
  billable: number;
  studentLoan?: StudentLoanPlan | null;
  /** Hours in a billable day, for the hourly rate. */
  hoursPerDay?: number;
}

export function dayRate(i: DayRateInput) {
  // profit needed: the smallest profit whose after-tax figure reaches the take-home (tax only goes up with profit)
  let lo = Math.max(0, i.takeHome);
  let hi = Math.max(1, i.takeHome) * 3 + 10_000;
  for (let n = 0; n < 60; n++) {
    const mid = (lo + hi) / 2;
    if (mid - estimateTax(mid, i.studentLoan ?? null).total >= i.takeHome) hi = mid;
    else lo = mid;
  }
  const profit = Math.ceil(hi);
  const tax = estimateTax(profit, i.studentLoan ?? null);
  const income = profit + Math.max(0, i.expenses);
  const workingDays = Math.max(0, 52 - i.weeksOff) * i.daysPerWeek;
  const billableDays = Math.round(workingDays * i.billable);
  const rate = billableDays > 0 ? income / billableDays : 0;
  return {
    profit,
    tax,
    income,
    workingDays,
    billableDays,
    dayRate: Math.ceil(rate),
    hourly: Math.ceil(rate / (i.hoursPerDay ?? 7.5)),
    /** Rounded up to the next £25, a tidier figure to quote. */
    quoteRate: Math.ceil(rate / 25) * 25,
  };
}

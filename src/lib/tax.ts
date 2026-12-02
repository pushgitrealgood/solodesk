/**
 * UK sole-trader tax helpers: tax years, Self Assessment (SA103S) categories and an estimate of income tax,
 * Class 4 NI and student loan. Rates are an ESTIMATE for planning, not tax advice; check them each April and
 * after a Budget: https://www.gov.uk/income-tax-rates · https://www.gov.uk/self-employed-national-insurance-rates
 */

export const RATES = {
  label: "2026/27",
  personalAllowance: 12_570,
  /** Personal allowance falls by £1 for every £2 of income over this. */
  allowanceTaperFrom: 100_000,
  basicBand: 37_700,
  additionalFrom: 125_140,
  basicRate: 0.2,
  higherRate: 0.4,
  additionalRate: 0.45,
  class4Lower: 12_570,
  class4Upper: 50_270,
  class4Main: 0.06,
  class4Additional: 0.02,
  /** Trading allowance: claim £1,000 instead of real expenses when that's better. */
  tradingAllowance: 1_000,
  vatThreshold: 90_000,
  /** No payments on account when the year's bill is under this. */
  paymentOnAccountMin: 1_000,
};

export const STUDENT_LOAN_PLANS = {
  plan1: { label: "Plan 1", threshold: 26_900, rate: 0.09 },
  plan2: { label: "Plan 2", threshold: 29_385, rate: 0.09 },
  plan4: { label: "Plan 4 (Scotland)", threshold: 33_795, rate: 0.09 },
  plan5: { label: "Plan 5", threshold: 25_000, rate: 0.09 },
  postgrad: { label: "Postgraduate loan", threshold: 21_000, rate: 0.06 },
} as const;
export type StudentLoanPlan = keyof typeof STUDENT_LOAN_PLANS;

/** Income categories → SA103S box. */
export const INCOME_CATEGORIES: { name: string; box: number; hint?: string }[] = [
  { name: "Client work", box: 9 },
  { name: "Product sales", box: 9 },
  { name: "Other business income", box: 10, hint: "Grants, insurance payouts and other business income that isn't a sale" },
];

/** Expense categories in plain words → SA103S box (allowable expenses, boxes 11–19). */
export const EXPENSE_CATEGORIES: { name: string; box: number; hint?: string }[] = [
  { name: "Materials & stock", box: 11, hint: "Things you buy to sell or use up in the work" },
  { name: "Travel & mileage", box: 12, hint: "Train / bus fares, parking, 45p a mile for your own car" },
  { name: "Subcontractors & staff", box: 13 },
  { name: "Rent, power & insurance", box: 14, hint: "Studio rent, business insurance" },
  { name: "Use of home", box: 14, hint: "HMRC flat rate: £10–£26 a month by hours worked at home" },
  { name: "Repairs & maintenance", box: 15 },
  { name: "Accountant & legal", box: 16 },
  { name: "Bank & card fees", box: 17, hint: "Business account fees, card / Stripe / PayPal fees" },
  { name: "Phone & internet", box: 18, hint: "The business share" },
  { name: "Software & subscriptions", box: 18 },
  { name: "Office & stationery", box: 18 },
  { name: "Equipment", box: 19, hint: "Computers, cameras, tools (cash basis: claim them as expenses; not cars)" },
  { name: "Advertising & marketing", box: 19, hint: "Not client entertaining: that isn't allowable" },
  { name: "Training", box: 19, hint: "Keeping your skills up to date" },
  { name: "Other", box: 19 },
];

export const SA103S_BOXES: Record<number, string> = {
  9: "Turnover",
  10: "Any other business income",
  11: "Costs of goods bought for resale or goods used",
  12: "Car, van and travel expenses",
  13: "Wages, salaries and other staff costs",
  14: "Rent, rates, power and insurance costs",
  15: "Repairs and maintenance of property and equipment",
  16: "Accountancy, legal and other professional fees",
  17: "Interest and bank and credit card financial charges",
  18: "Phone, fax, stationery and other office costs",
  19: "Other allowable business expenses",
  20: "Total allowable expenses",
};

export const categoryBox = (kind: "income" | "expense", category: string) =>
  (kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).find((c) => c.name === category)?.box ?? (kind === "income" ? 9 : 19);

// ───────── tax years ─────────

export interface TaxYear {
  startYear: number;
  label: string;
  from: string;
  to: string;
  /** Online return and the balancing payment (plus the 1st payment on account for the next year). */
  filingDeadline: string;
  /** Payments on account for this year: 31 Jan in the year, 31 Jul after it. */
  poa1Due: string;
  poa2Due: string;
}

export function taxYear(startYear: number): TaxYear {
  return {
    startYear,
    label: `${startYear}/${String(startYear + 1).slice(2)}`,
    from: `${startYear}-04-06`,
    to: `${startYear + 1}-04-05`,
    filingDeadline: `${startYear + 2}-01-31`,
    poa1Due: `${startYear + 1}-01-31`,
    poa2Due: `${startYear + 1}-07-31`,
  };
}

/** The tax year (by its start year) a YYYY-MM-DD date falls in. */
export function taxYearOfDate(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return m > 4 || (m === 4 && d >= 6) ? y : y - 1;
}

export const todayIso = () => new Date().toISOString().slice(0, 10);
/** YYYY-MM-DD, `days` from today (negative = in the past). */
export const isoDaysFromToday = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
export const currentTaxYear = () => taxYearOfDate(todayIso());

/** Tax-year months for charts, Apr … Mar (1–5 April counts in the previous March). */
export function taxYearMonths(startYear: number) {
  const names = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];
  return names.map((name, i) => {
    const month = ((3 + i) % 12) + 1;
    const year = i < 9 ? startYear : startYear + 1;
    return { key: `${year}-${String(month).padStart(2, "0")}`, name };
  });
}

export function monthKey(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  if (m === 4 && d <= 5) return `${y}-03`;
  return date.slice(0, 7);
}

/** How far through a tax year a date is (0–1), for projecting the year's figures. */
export function yearProgress(startYear: number, date = todayIso()) {
  const from = Date.parse(`${startYear}-04-06`);
  const to = Date.parse(`${startYear + 1}-04-06`);
  return Math.min(1, Math.max(0, (Date.parse(date) - from) / (to - from)));
}

// ───────── the estimate ─────────

export interface TaxEstimate {
  profit: number;
  personalAllowance: number;
  incomeTax: number;
  class4: number;
  studentLoan: number;
  total: number;
  effectiveRate: number;
  /** Payments on account due for the next year (each), 0 when not needed. */
  paymentOnAccount: number;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function estimateTax(profit: number, studentLoanPlan: StudentLoanPlan | null = null, r = RATES): TaxEstimate {
  const p = Math.max(0, profit);
  const allowance = Math.max(0, r.personalAllowance - Math.max(0, (p - r.allowanceTaperFrom) / 2));
  const taxable = Math.max(0, p - allowance);
  const incomeTax =
    Math.min(taxable, r.basicBand) * r.basicRate +
    Math.max(0, Math.min(taxable, r.additionalFrom) - r.basicBand) * r.higherRate +
    Math.max(0, taxable - r.additionalFrom) * r.additionalRate;
  const class4 =
    Math.max(0, Math.min(p, r.class4Upper) - r.class4Lower) * r.class4Main + Math.max(0, p - r.class4Upper) * r.class4Additional;
  const plan = studentLoanPlan ? STUDENT_LOAN_PLANS[studentLoanPlan] : null;
  const studentLoan = plan ? Math.floor(Math.max(0, p - plan.threshold) * plan.rate) : 0;
  const total = incomeTax + class4 + studentLoan;
  // payments on account cover income tax + Class 4 only (not student loan)
  const poaBase = incomeTax + class4;
  return {
    profit: r2(p),
    personalAllowance: r2(allowance),
    incomeTax: r2(incomeTax),
    class4: r2(class4),
    studentLoan: r2(studentLoan),
    total: r2(total),
    effectiveRate: p > 0 ? total / p : 0,
    paymentOnAccount: poaBase >= r.paymentOnAccountMin ? r2(poaBase / 2) : 0,
  };
}

// ───────── a year's figures from transactions ─────────

export interface Txn {
  kind: "income" | "expense";
  date: string;
  amount: number;
  category: string;
}

export interface YearFigures {
  year: TaxYear;
  income: number;
  expenses: number;
  profit: number;
  /** SA103S box → amount (9, 10, 11–19, 20 = total expenses). */
  boxes: Record<number, number>;
  byMonth: { key: string; name: string; income: number; expenses: number }[];
  /** The £1,000 trading allowance beats real expenses. */
  tradingAllowanceBetter: boolean;
  /** Profit using whichever is better: real expenses or the trading allowance. */
  bestProfit: number;
}

export function yearFigures(startYear: number, txns: Txn[]): YearFigures {
  const year = taxYear(startYear);
  const inYear = txns.filter((t) => t.date >= year.from && t.date <= year.to);
  const boxes: Record<number, number> = {};
  const months = taxYearMonths(startYear).map((m) => ({ ...m, income: 0, expenses: 0 }));
  let income = 0;
  let expenses = 0;
  for (const t of inYear) {
    const amount = Number(t.amount);
    const box = categoryBox(t.kind, t.category);
    boxes[box] = r2((boxes[box] ?? 0) + amount);
    const month = months.find((m) => m.key === monthKey(t.date));
    if (t.kind === "income") {
      income += amount;
      if (month) month.income = r2(month.income + amount);
    } else {
      expenses += amount;
      if (month) month.expenses = r2(month.expenses + amount);
    }
  }
  boxes[20] = r2(expenses);
  const profit = r2(income - expenses);
  const tradingAllowanceBetter = income > 0 && expenses < RATES.tradingAllowance;
  const bestProfit = r2(tradingAllowanceBetter ? Math.max(0, income - Math.min(income, RATES.tradingAllowance)) : profit);
  return { year, income: r2(income), expenses: r2(expenses), profit, boxes, byMonth: months, tradingAllowanceBetter, bestProfit };
}

// ───────── limited companies: Corporation Tax ─────────

/** Corporation Tax rates from 1 April 2023 (check each Budget): 19% up to £50k, 25% over £250k, marginal relief between. */
export const CT = { smallRate: 0.19, mainRate: 0.25, lower: 50_000, upper: 250_000, reliefFraction: 3 / 200 };

/** Estimated Corporation Tax on a year's profit (one company, no associated companies, a 12-month period). */
export function corporationTax(profit: number) {
  const p = Math.max(0, profit);
  let tax: number;
  if (p <= CT.lower) tax = p * CT.smallRate;
  else if (p >= CT.upper) tax = p * CT.mainRate;
  else tax = p * CT.mainRate - (CT.upper - p) * CT.reliefFraction;
  tax = Math.round(tax * 100) / 100;
  return { profit: p, tax, rate: p ? tax / p : 0, band: p <= CT.lower ? "Small profits rate (19%)" : p >= CT.upper ? "Main rate (25%)" : "Marginal relief (between 19% and 25%)" };
}

/** A company's financial year containing `date`, ending at the end of `yearEndMonth`, with its key deadlines. */
export function companyYear(yearEndMonth: number, date = todayIso()) {
  const [y, m] = date.split("-").map(Number);
  const endYear = m <= yearEndMonth ? y : y + 1;
  const iso = (yy: number, mm: number, dd: number) => new Date(Date.UTC(yy, mm, dd)).toISOString().slice(0, 10);
  const to = iso(endYear, yearEndMonth, 0); // last day of the year-end month
  const from = iso(endYear - 1, yearEndMonth, 1);
  const end = new Date(`${to}T12:00:00Z`);
  // month arithmetic from the year end: a 31 Mar year end pays by 1 Jan, files accounts by 31 Dec and the CT600 by 31 Mar
  const firstOf = (monthsAfter: number) => iso(endYear, yearEndMonth + monthsAfter, 1);
  const lastOf = (monthsAfter: number) => iso(endYear, yearEndMonth + monthsAfter, 0);
  return {
    from,
    to,
    label: `year to ${end.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}`,
    /** Pay Corporation Tax: 9 months and 1 day after the year end. */
    payBy: firstOf(9),
    /** File accounts at Companies House: 9 months after the year end. */
    accountsBy: lastOf(9),
    /** File the CT600 return: 12 months after the year end. */
    returnBy: lastOf(12),
  };
}

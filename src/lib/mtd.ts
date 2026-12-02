/**
 * Making Tax Digital for Income Tax (self-employment): quarterly update periods, deadlines and the figures HMRC asks for.
 * From 2025/26 each quarterly update is cumulative: the year-to-date totals from the start of the tax year to the end of the quarter.
 * DeskPop doesn't send updates itself (yet); these figures go into HMRC-recognised or bridging software.
 */
import { RATES, taxYear, type Txn } from "./tax";

export interface MtdQuarter {
  n: 1 | 2 | 3 | 4;
  /** The quarter itself. */
  from: string;
  to: string;
  /** Send the update by this date. */
  due: string;
  /** The year-to-date period the update covers (start of the tax year to the end of this quarter). */
  ytdFrom: string;
}

/** The four update periods of a tax year: standard (6 Apr–5 Jul…) or calendar quarters (1 Apr–30 Jun…), which you can choose in your software. */
export function mtdQuarters(startYear: number, calendar = false): MtdQuarter[] {
  const y = startYear;
  const ytdFrom = calendar ? `${y}-04-01` : `${y}-04-06`;
  const periods: [string, string, string][] = calendar
    ? [
        [`${y}-04-01`, `${y}-06-30`, `${y}-08-07`],
        [`${y}-07-01`, `${y}-09-30`, `${y}-11-07`],
        [`${y}-10-01`, `${y}-12-31`, `${y + 1}-02-07`],
        [`${y + 1}-01-01`, `${y + 1}-03-31`, `${y + 1}-05-07`],
      ]
    : [
        [`${y}-04-06`, `${y}-07-05`, `${y}-08-07`],
        [`${y}-07-06`, `${y}-10-05`, `${y}-11-07`],
        [`${y}-10-06`, `${y + 1}-01-05`, `${y + 1}-02-07`],
        [`${y + 1}-01-06`, `${y + 1}-04-05`, `${y + 1}-05-07`],
      ];
  return periods.map(([from, to, due], i) => ({ n: (i + 1) as MtdQuarter["n"], from, to, due, ytdFrom }));
}

/** HMRC's self-employment categories (the field names their software uses), with DeskPop's categories in each. */
export const MTD_FIELDS: { field: string; label: string; kind: "income" | "expense"; categories: string[] }[] = [
  { field: "turnover", label: "Turnover", kind: "income", categories: ["Client work", "Product sales"] },
  { field: "other", label: "Other business income", kind: "income", categories: ["Other business income"] },
  { field: "costOfGoods", label: "Cost of goods", kind: "expense", categories: ["Materials & stock"] },
  { field: "wagesAndStaffCosts", label: "Staff and subcontractor costs", kind: "expense", categories: ["Subcontractors & staff"] },
  { field: "carVanTravelExpenses", label: "Car, van and travel", kind: "expense", categories: ["Travel & mileage"] },
  { field: "premisesRunningCosts", label: "Rent, rates, power and insurance", kind: "expense", categories: ["Rent, power & insurance", "Use of home"] },
  { field: "maintenanceCosts", label: "Repairs and maintenance", kind: "expense", categories: ["Repairs & maintenance"] },
  { field: "adminCosts", label: "Phone, stationery and office", kind: "expense", categories: ["Phone & internet", "Software & subscriptions", "Office & stationery"] },
  { field: "advertisingCosts", label: "Advertising and marketing", kind: "expense", categories: ["Advertising & marketing"] },
  { field: "financeCharges", label: "Bank and card charges", kind: "expense", categories: ["Bank & card fees"] },
  { field: "professionalFees", label: "Accountancy and legal fees", kind: "expense", categories: ["Accountant & legal"] },
  { field: "otherExpenses", label: "Other allowable expenses", kind: "expense", categories: ["Equipment", "Training", "Other"] },
];

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Which HMRC field a transaction belongs in (anything unknown: turnover or other expenses). */
export function mtdField(t: Pick<Txn, "kind" | "category">) {
  return MTD_FIELDS.find((f) => f.kind === t.kind && f.categories.includes(t.category))?.field ?? (t.kind === "income" ? "turnover" : "otherExpenses");
}

export interface MtdFigures {
  /** field → amount, year to date. */
  fields: Record<string, number>;
  income: number;
  expenses: number;
  profit: number;
  /** Turnover under the VAT threshold: HMRC lets you send expenses as one total ("consolidated expenses"). */
  canConsolidate: boolean;
}

/** Totals between two dates, in HMRC's categories. */
export function mtdFigures(txns: Txn[], from: string, to: string): MtdFigures {
  const fields: Record<string, number> = Object.fromEntries(MTD_FIELDS.map((f) => [f.field, 0]));
  let income = 0;
  let expenses = 0;
  for (const t of txns) {
    if (t.date < from || t.date > to) continue;
    const amount = Number(t.amount);
    fields[mtdField(t)] = r2(fields[mtdField(t)] + amount);
    if (t.kind === "income") income += amount;
    else expenses += amount;
  }
  return { fields, income: r2(income), expenses: r2(expenses), profit: r2(income - expenses), canConsolidate: income < RATES.vatThreshold };
}

export type MtdStatus = "upcoming" | "open" | "finished" | "ready" | "overdue" | "sent";
export const MTD_STATUS: Record<MtdStatus, { label: string; tone: string }> = {
  upcoming: { label: "Not started", tone: "bg-paper text-muted ring-1 ring-line" },
  open: { label: "In progress", tone: "bg-paper text-ink ring-1 ring-line" },
  finished: { label: "Finished", tone: "bg-paper text-muted ring-1 ring-line" },
  ready: { label: "Ready to send", tone: "bg-warn-soft text-warn" },
  overdue: { label: "Overdue", tone: "bg-bad-soft text-bad" },
  sent: { label: "Sent", tone: "bg-good-soft text-good" },
};

/** Where a quarter is up to. Only people signed up for MTD (`signedUp`) see "Ready to send" / "Overdue". */
export function mtdStatus(q: MtdQuarter, today: string, sent: boolean, signedUp = true): MtdStatus {
  if (sent) return "sent";
  if (today < q.from) return "upcoming";
  if (today <= q.to) return "open";
  if (!signedUp) return "finished";
  return today <= q.due ? "ready" : "overdue";
}

/** The key a quarter's "sent" mark is saved under (prefs.mtd_sent). */
export const mtdKey = (startYear: number, n: number) => `${startYear}-q${n}`;

/** The quarter to show figures for: the earliest finished one not yet sent, else the one in progress. */
export function mtdFocus(quarters: MtdQuarter[], today: string, sent: Record<string, string>, startYear: number) {
  return quarters.find((q) => today > q.to && !sent[mtdKey(startYear, q.n)]) ?? quarters.find((q) => today >= q.from && today <= q.to) ?? quarters[3];
}

/** A one-page CSV for a quarterly update: year-to-date figures in HMRC's categories, to copy into (or map with) MTD software. */
export function mtdCsvRows(opts: { business: string; startYear: number; q: MtdQuarter; figures: MtdFigures; calendar: boolean }) {
  const { business, startYear, q, figures } = opts;
  return [
    ["Making Tax Digital quarterly update (self-employment)", ""],
    ["Business", business],
    ["Tax year", taxYear(startYear).label],
    ["Quarter", `Q${q.n} (${q.from} to ${q.to})`],
    ["Update covers (year to date)", `${q.ytdFrom} to ${q.to}`],
    ["Send to HMRC by", q.due],
    ["Quarters", opts.calendar ? "Calendar quarters" : "Standard quarters"],
    [],
    ["HMRC field", "Category", "Amount (£)"],
    ...MTD_FIELDS.map((f) => [f.field, f.label, figures.fields[f.field].toFixed(2)]),
    [],
    ["consolidatedExpenses", "Total expenses (one figure, if turnover is under the VAT threshold)", figures.expenses.toFixed(2)],
    ["", "Total income", figures.income.toFixed(2)],
    ["", "Profit", figures.profit.toFixed(2)],
  ];
}

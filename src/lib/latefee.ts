/**
 * UK statutory late-payment interest and compensation (Late Payment of Commercial Debts (Interest) Act 1998), for
 * business-to-business invoices: 8% a year above the "reference rate", plus a fixed sum by invoice size.
 *
 * The reference rate is the Bank of England base rate on 31 December (for debts due January–June) or 30 June (for
 * debts due July–December), fixed for those six months. Add a line to REFERENCE_RATES each January and July
 * (https://www.bankofengland.co.uk/monetary-policy/the-interest-rate-bank-rate). For a period not listed yet,
 * LATE_PAYMENT_BASE_RATE is used, then the latest listed rate.
 */
export const REFERENCE_RATES: { from: string; rate: number }[] = [
  { from: "2024-01-01", rate: 5.25 },
  { from: "2024-07-01", rate: 5.25 },
  { from: "2025-01-01", rate: 4.75 },
  { from: "2025-07-01", rate: 4.25 },
  { from: "2026-01-01", rate: 3.75 },
  { from: "2026-07-01", rate: 3.75 },
];
export const STATUTORY_MARGIN = 8;

const envRate = Number(process.env.LATE_PAYMENT_BASE_RATE ?? "");
const LATEST = REFERENCE_RATES[REFERENCE_RATES.length - 1];

/** Start of the six-month period a date falls in (1 Jan or 1 Jul). */
const periodStart = (date: string) => `${date.slice(0, 4)}-${Number(date.slice(5, 7)) <= 6 ? "01" : "07"}-01`;

/** The fallback rate on the server, for periods after the table (pass it to browser components, which can't read it). */
export const serverFallbackRate = () => (envRate > 0 ? envRate : LATEST.rate);

/** The reference rate for a debt that fell due on `dueDate`. */
export function referenceRate(dueDate: string, fallback = serverFallbackRate()) {
  const start = periodStart(dueDate);
  if (start > LATEST.from) return fallback;
  const hit = [...REFERENCE_RATES].reverse().find((r) => r.from <= start);
  return (hit ?? REFERENCE_RATES[0]).rate;
}

/** Fixed compensation per invoice: £40 under £1,000, £70 under £10,000, £100 from £10,000. */
export const fixedCompensation = (total: number) => (total < 1000 ? 40 : total < 10000 ? 70 : 100);

export function lateFee(total: number, dueDate: string, today = new Date().toISOString().slice(0, 10), fallbackRate?: number) {
  const days = Math.max(0, Math.round((Date.parse(today) - Date.parse(dueDate)) / 86_400_000));
  const base = referenceRate(dueDate, fallbackRate);
  const rate = base + STATUTORY_MARGIN;
  const daily = Math.round(total * (rate / 100) * (1 / 365) * 100) / 100;
  const interest = Math.round(total * (rate / 100) * (days / 365) * 100) / 100;
  const fixed = fixedCompensation(total);
  return { days, base, rate, daily, interest, fixed, total: Math.round((interest + fixed) * 100) / 100 };
}

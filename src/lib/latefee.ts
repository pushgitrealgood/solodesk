/**
 * UK statutory late-payment interest and compensation (Late Payment of Commercial Debts (Interest) Act 1998), for
 * business-to-business invoices: 8% a year above the Bank of England base rate, plus a fixed sum by invoice size.
 * Set LATE_PAYMENT_BASE_RATE to the base rate in force (check https://www.bankofengland.co.uk/monetary-policy/the-interest-rate-bank-rate).
 */
export const BASE_RATE = Number(process.env.LATE_PAYMENT_BASE_RATE ?? "4") || 4;
export const STATUTORY_MARGIN = 8;

export function lateFee(total: number, dueDate: string, today = new Date().toISOString().slice(0, 10)) {
  const days = Math.max(0, Math.round((Date.parse(today) - Date.parse(dueDate)) / 86_400_000));
  const rate = BASE_RATE + STATUTORY_MARGIN;
  const interest = Math.round(total * (rate / 100) * (days / 365) * 100) / 100;
  const fixed = total < 1000 ? 40 : total < 10000 ? 70 : 100;
  return { days, rate, interest, fixed, total: Math.round((interest + fixed) * 100) / 100 };
}

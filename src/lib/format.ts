const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
const gbp0 = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });

export const money = (n: number | string | null | undefined) => gbp.format(Number(n ?? 0));
/** Whole pounds, for dashboards. */
export const money0 = (n: number | string | null | undefined) => gbp0.format(Math.round(Number(n ?? 0)));

/** "5 Dec 2026" from YYYY-MM-DD (no timezone shifts). */
export function date(iso: string | null | undefined) {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function daysUntil(iso: string, today = new Date().toISOString().slice(0, 10)) {
  return Math.round((Date.parse(iso) - Date.parse(today)) / 86_400_000);
}

/** "today", "in 3 days", "2 days ago" */
export function relDays(iso: string) {
  const n = daysUntil(iso);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n === -1) return "yesterday";
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}

export const pct = (n: number) => `${Math.round(n * 100)}%`;

/** Minutes as h:mm, e.g. 90 → "1:30". */
export const hm = (minutes: number) => `${Math.floor(minutes / 60)}:${String(Math.round(minutes % 60)).padStart(2, "0")}`;

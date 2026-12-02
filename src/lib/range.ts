import { currentTaxYear, taxYear, todayIso } from "./tax";

export type RangeKey = "w" | "lw" | "m" | "lm" | "q" | "lq" | "ty" | "lty" | "custom";
export const RANGE_LABELS: Record<RangeKey, string> = {
  w: "This week",
  lw: "Last week",
  m: "This month",
  lm: "Last month",
  q: "This quarter",
  lq: "Last quarter",
  ty: "This tax year",
  lty: "Last tax year",
  custom: "Custom dates",
};

const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
const fmt = (s: string, opts: Intl.DateTimeFormatOptions) => new Date(`${s}T12:00:00Z`).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });

/**
 * The date range a page is showing, from ?range=… (and ?from / ?to for custom); with no ?range, `fallback` (the tax year unless the page says otherwise).
 * Weeks run Monday to Sunday; quarters are calendar quarters (Jan–Mar, Apr–Jun…).
 */
export function resolveRange(sp: Record<string, string | string[] | undefined>, today = todayIso(), fallback: RangeKey = "ty") {
  const key = (Object.keys(RANGE_LABELS) as RangeKey[]).includes(sp.range as RangeKey) ? (sp.range as RangeKey) : fallback;
  const [y, m] = today.split("-").map(Number);
  const mi = m - 1;
  let from: string, to: string;
  if (key === "w" || key === "lw") {
    const d = Number(today.slice(8, 10));
    const monday = d - ((new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7) - (key === "lw" ? 7 : 0);
    [from, to] = [iso(y, mi, monday), iso(y, mi, monday + 6)];
  } else if (key === "m") [from, to] = [iso(y, mi, 1), iso(y, mi + 1, 0)];
  else if (key === "lm") [from, to] = [iso(y, mi - 1, 1), iso(y, mi, 0)];
  else if (key === "q" || key === "lq") {
    const q0 = Math.floor(mi / 3) * 3 - (key === "lq" ? 3 : 0);
    [from, to] = [iso(y, q0, 1), iso(y, q0 + 3, 0)];
  } else if (key === "custom" && isDate(sp.from) && isDate(sp.to) && sp.from <= sp.to) [from, to] = [sp.from, sp.to];
  else {
    const t = taxYear(currentTaxYear() - (key === "lty" ? 1 : 0));
    [from, to] = [t.from, t.to];
  }
  const label =
    key === "ty" || key === "lty"
      ? `Tax year ${taxYear(Number(from.slice(0, 4))).label}`
      : key === "m" || key === "lm"
        ? fmt(from, { month: "long", year: "numeric" })
        : `${fmt(from, { day: "numeric", month: "short", year: from.slice(0, 4) === to.slice(0, 4) ? undefined : "numeric" })} – ${fmt(to, { day: "numeric", month: "short", year: "numeric" })}`;
  return { key: key === "custom" && !isDate(sp.from) ? fallback : key, from, to, label };
}

/** Months covered by a range, for the bar chart. */
export function monthsBetween(from: string, to: string) {
  const out: { key: string; name: string }[] = [];
  let y = Number(from.slice(0, 4));
  let m = Number(from.slice(5, 7)) - 1;
  const end = to.slice(0, 7);
  while (out.length < 36) {
    const key = `${y}-${String(m + 1).padStart(2, "0")}`;
    out.push({ key, name: new Date(Date.UTC(y, m, 1)).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }) });
    if (key >= end) break;
    m++;
    if (m === 12) [y, m] = [y + 1, 0];
  }
  return out;
}

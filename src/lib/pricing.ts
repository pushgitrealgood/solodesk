import { hm, money } from "./format";
import type { InvoiceItem, Project } from "./types";

export const PRICING_LABEL = { fixed: "Fixed price", items: "Itemised", hourly: "Hourly" } as const;

export const itemsTotal = (items: InvoiceItem[]) => Math.round(items.reduce((s, i) => s + Number(i.quantity) * Number(i.unit_price), 0) * 100) / 100;

/** What a project is worth, however it's priced: a fixed price, its line items, or its rate × hours logged. */
export function projectPrice(p: Pick<Project, "pricing" | "quote" | "items" | "hourly_rate">, minutes = 0) {
  if (p.pricing === "items") {
    const total = itemsTotal(p.items ?? []);
    return { amount: (p.items ?? []).length ? total : null, label: "Items total", detail: `${(p.items ?? []).length} item${(p.items ?? []).length === 1 ? "" : "s"}` };
  }
  if (p.pricing === "hourly") {
    const rate = p.hourly_rate != null ? Number(p.hourly_rate) : null;
    return { amount: rate != null ? Math.round((minutes / 60) * rate * 100) / 100 : null, label: "Hourly", detail: rate != null ? `${money(rate)}/h × ${hm(minutes)} h` : "set a rate" };
  }
  return { amount: p.quote != null ? Number(p.quote) : null, label: "Fixed price", detail: "" };
}

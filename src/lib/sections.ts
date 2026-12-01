import type { SectionPrefs } from "./types";

export type SectionDef = { id: string; label: string };

/** The sidebar's own pages (below Home). Money holds invoices, money in & out and tax as tabs; the month-by-month chart is on Home. */
export const OVERVIEW_SECTIONS: SectionDef[] = [
  { id: "diary", label: "Diary" },
  { id: "money", label: "Money" },
  { id: "time", label: "Time" },
];

export const MONEY_TABS = [
  { id: "invoices", label: "Invoices", path: "/app/invoices" },
  { id: "money", label: "In & out", path: "/app/money" },
  { id: "tax", label: "Tax", path: "/app/tax" },
];

export const CLIENT_SECTIONS: SectionDef[] = [
  { id: "c-projects", label: "Projects" },
  { id: "c-quotes", label: "Quotes" },
  { id: "c-invoices", label: "Invoices" },
  { id: "c-money", label: "Money in & out" },
  { id: "c-portal", label: "Client page" },
  { id: "c-details", label: "Details" },
];

/** Client tab → URL segment under /app/clients/<id> (projects is the client's main page). */
export const CLIENT_SLUG: Record<string, string> = {
  "c-projects": "",
  "c-quotes": "quotes",
  "c-invoices": "invoices",
  "c-money": "money",
  "c-portal": "client-page",
  "c-details": "details",
};

/** Sidebar page → its link, and the paths that light it up. */
export const OVERVIEW_PATH: Record<string, string> = {
  diary: "/app/diary",
  money: "/app/invoices",
  time: "/app/time",
  // pages reached through Money's tabs (base for their own links)
  invoices: "/app/invoices",
  tax: "/app/tax",
};
export const OVERVIEW_MATCH: Record<string, string[]> = {
  diary: ["/app/diary"],
  money: ["/app/invoices", "/app/money", "/app/tax", "/app/quotes"],
  time: ["/app/time"],
};

/** The sections in the user's order (new sections go at the end), split into shown and hidden. */
export function arrange(defs: SectionDef[], prefs: SectionPrefs | undefined) {
  const order = prefs?.order ?? [];
  const rank = (id: string) => {
    const i = order.indexOf(id);
    return i === -1 ? order.length + defs.findIndex((d) => d.id === id) : i;
  };
  const sorted = [...defs].sort((a, b) => rank(a.id) - rank(b.id));
  const hidden = new Set(prefs?.hidden ?? []);
  return { shown: sorted.filter((d) => !hidden.has(d.id)), hidden: sorted.filter((d) => hidden.has(d.id)), all: sorted, hiddenIds: hidden };
}

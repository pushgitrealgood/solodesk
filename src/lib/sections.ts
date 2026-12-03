import type { SectionPrefs } from "./types";

export type SectionDef = { id: string; label: string };

/** The sidebar's own pages (below Home). Money holds invoices, quotes, money in & out and tax as tabs; the month-by-month chart is on Home. */
export const OVERVIEW_SECTIONS: SectionDef[] = [
  { id: "clients", label: "Clients" },
  { id: "diary", label: "Diary" },
  { id: "money", label: "Money" },
  { id: "time", label: "Time" },
];

export const MONEY_TABS = [
  { id: "invoices", label: "Invoices", path: "/app/invoices" },
  { id: "quotes", label: "Quotes", path: "/app/quotes" },
  { id: "money", label: "In & out", path: "/app/money" },
  { id: "tax", label: "Tax", path: "/app/tax" },
];

/** A client's tabs, and the sections each one shows. */
export const CLIENT_SECTIONS: SectionDef[] = [
  { id: "c-projects", label: "Projects" },
  { id: "c-money", label: "Money" },
  { id: "c-details", label: "Details" },
];
export const CLIENT_TAB_BLOCKS: Record<string, string[]> = {
  "c-projects": ["c-projects"],
  "c-money": ["c-invoices", "c-quotes", "c-money"],
  "c-details": ["c-portal", "c-details"],
};

/** Client tab → URL segment under /app/clients/<id> (projects is the client's main page). */
export const CLIENT_SLUG: Record<string, string> = {
  "c-projects": "",
  "c-money": "money",
  "c-details": "details",
};
/** Old tab addresses → the tab they're in now. */
export const CLIENT_OLD_SLUG: Record<string, string> = { quotes: "money", invoices: "money", "client-page": "details" };

/** Sidebar page → its link, and the paths that light it up. */
export const OVERVIEW_PATH: Record<string, string> = {
  clients: "/app/clients",
  diary: "/app/diary",
  money: "/app/invoices",
  time: "/app/time",
  // pages reached through Money's tabs (base for their own links)
  invoices: "/app/invoices",
  quotes: "/app/quotes",
  tax: "/app/tax",
};
export const OVERVIEW_MATCH: Record<string, string[]> = {
  clients: ["/app/clients", "/app/projects"],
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

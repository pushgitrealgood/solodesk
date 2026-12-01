import type { SectionPrefs } from "./types";

export type SectionDef = { id: string; label: string };

export const OVERVIEW_SECTIONS: SectionDef[] = [
  { id: "diary", label: "Diary" },
  { id: "year", label: "Month by month" },
  { id: "invoices", label: "Invoices" },
  { id: "time", label: "Time" },
  { id: "money", label: "Money in & out" },
  { id: "tax", label: "Tax" },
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

/** Overview section → its page. */
export const OVERVIEW_PATH: Record<string, string> = {
  diary: "/app/diary",
  year: "/app/months",
  invoices: "/app/invoices",
  time: "/app/time",
  money: "/app/money",
  tax: "/app/tax",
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

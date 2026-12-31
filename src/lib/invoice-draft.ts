/**
 * The free invoice generator's draft, kept in the visitor's browser (localStorage), and the hand-off into DeskPop:
 * the tool sets HANDOFF_KEY when they choose to send or track the invoice with DeskPop, and once they're signed in
 * the app offers to bring the invoice in (client, line items, their details, and invoice numbering that carries on).
 * Shared by the public tool and the app, so nothing here may be server-only.
 */
export type DraftItem = { description: string; qty: string; price: string };
export type InvoiceDraft = {
  fromName: string;
  fromDetails: string;
  toName: string;
  toDetails: string;
  number: string;
  issued: string;
  due: string;
  items: DraftItem[];
  vat: boolean;
  vatNumber: string;
  payment: string;
  notes: string;
};

export const DRAFT_KEY = "deskpop-invoice-generator";
export const HANDOFF_KEY = "deskpop-invoice-handoff";

export const draftNumber = (s: string) => Number(String(s).replace(/[£,\s]/g, "")) || 0;
export const draftTotal = (d: InvoiceDraft) => {
  const sub = d.items.reduce((s, it) => s + draftNumber(it.qty) * draftNumber(it.price), 0);
  return d.vat ? sub + Math.round(sub * 20) / 100 : sub;
};
/** Anything worth bringing in: a client or a priced line. */
export const draftHasContent = (d: InvoiceDraft) => !!d.toName.trim() || d.items.some((it) => it.description.trim() && draftNumber(it.price) > 0);

/** "INV-001" → { prefix: "INV-", next: 2 }; null when the number doesn't end in digits. */
export function nextNumbering(number: string): { prefix: string; next: number } | null {
  const m = /^(.{0,12}?)(\d{1,6})$/.exec(number.trim());
  if (!m) return null;
  return { prefix: m[1], next: Number(m[2]) + 1 };
}

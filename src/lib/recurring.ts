import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { emailInvoice } from "./notify";
import { can } from "./plans";

export const REPEATS = { weekly: "Every week", monthly: "Every month", quarterly: "Every 3 months", yearly: "Every year" } as const;
export type Repeat = keyof typeof REPEATS | "none";

/** The date one period after `iso`. */
export function nextDate(iso: string, repeat: Repeat) {
  const d = new Date(`${iso}T12:00:00Z`);
  if (repeat === "weekly") d.setUTCDate(d.getUTCDate() + 7);
  if (repeat === "monthly") d.setUTCMonth(d.getUTCMonth() + 1);
  if (repeat === "quarterly") d.setUTCMonth(d.getUTCMonth() + 3);
  if (repeat === "yearly") d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Daily: makes the next copy of every repeating invoice that's due (fresh number and dates), as a draft or, when
 * "email it" is on, sent and emailed to the client. Then moves the template's next date on.
 */
export async function generateRecurring(db: SupabaseClient) {
  const today = new Date().toISOString().slice(0, 10);
  const { data: due } = await db.from("invoices").select("*").neq("repeat", "none").lte("repeat_next", today);
  let made = 0;
  for (const t of due ?? []) {
    if (t.repeat_until && t.repeat_next > t.repeat_until) {
      await db.from("invoices").update({ repeat: "none", repeat_next: null }).eq("id", t.id);
      continue;
    }
    const { data: biz } = await db.from("businesses").select("payment_terms_days, plan, plan_status").eq("owner_id", t.owner_id).maybeSingle();
    if (!can(biz, "recurring")) continue;
    const { data: number } = await db.rpc("take_invoice_number_for", { owner: t.owner_id });
    if (!number) continue;
    const issue = t.repeat_next as string;
    const dueDate = new Date(Date.parse(`${issue}T12:00:00Z`) + (biz?.payment_terms_days ?? 14) * 86_400_000).toISOString().slice(0, 10);
    // late-payment lines belong to the overdue original only
    const items = (t.items as { description: string; quantity: number; unit_price: number }[]).filter((i) => !/^(Late payment interest|Fixed late payment compensation)/.test(i.description));
    const total = Math.round(items.reduce((s, i) => s + Number(i.quantity) * Number(i.unit_price), 0) * 100) / 100;
    const { data: copy } = await db
      .from("invoices")
      .insert({ owner_id: t.owner_id, client_id: t.client_id, project_id: t.project_id, number, issue_date: issue, due_date: dueDate, items, total, notes: t.notes, status: "draft", repeat_of: t.id })
      .select("id")
      .single();
    await db.from("invoices").update({ repeat_next: nextDate(issue, t.repeat) }).eq("id", t.id);
    if (copy && t.repeat_email && can(biz, "email")) await emailInvoice(db, t.owner_id, copy.id);
    made++;
  }
  return made;
}

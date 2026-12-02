"use server";

import { revalidatePath } from "next/cache";
import { emailInvoice, emailQuote } from "@/lib/notify";
import { requireUser } from "@/lib/supabase/server";

export type SendState = { ok?: boolean; error?: string } | null;
const isId = (s: string) => /^[0-9a-f-]{36}$/.test(s);

/** "Email it": sends the invoice's private link to the client (a draft becomes Sent). */
export async function sendInvoiceEmail(id: string, prev: SendState): Promise<SendState> {
  void prev; // useActionState passes the previous result
  const { supabase, userId } = await requireUser();
  if (!isId(id)) return { error: "Not found" };
  const r = await emailInvoice(supabase, userId, id);
  revalidatePath("/app", "layout");
  return r.ok ? { ok: true } : { error: r.error };
}

export async function sendQuoteEmail(id: string, prev: SendState): Promise<SendState> {
  void prev; // useActionState passes the previous result
  const { supabase, userId } = await requireUser();
  if (!isId(id)) return { error: "Not found" };
  const r = await emailQuote(supabase, userId, id);
  revalidatePath("/app", "layout");
  return r.ok ? { ok: true } : { error: r.error };
}

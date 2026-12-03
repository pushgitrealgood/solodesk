"use server";

import { revalidatePath } from "next/cache";
import { tryPin } from "@/lib/portal";
import { respondToQuote } from "@/lib/quotes";
import { isToken } from "@/lib/share";
import { createAdminClient } from "@/lib/supabase/server";
import type { Client } from "@/lib/types";

export type RespondState = { error?: string; done?: boolean } | null;

/**
 * Accept / decline from the quote's private link. When the client has a client page, they confirm with its PIN (same
 * wrong-PIN lockout as the page), so the link alone can't accept a quote for them.
 */
export async function respondByLink(token: string, _prev: RespondState, fd: FormData): Promise<RespondState> {
  if (!isToken(token)) return { error: "This link isn't valid." };
  const db = createAdminClient();
  const { data: q } = await db.from("quotes").select("id, client_id, status").eq("share_token", token).maybeSingle();
  if (!q) return { error: "This link isn't valid." };
  if (q.status !== "sent") return { error: "This quote has already been answered." };
  const { data: client } = await db.from("clients").select("*").eq("id", q.client_id).maybeSingle<Client>();
  if (!client) return { error: "This link isn't valid." };
  if (client.pin_hash) {
    const result = await tryPin(client, String(fd.get("pin") ?? "").trim());
    if (result === "locked") return { error: "Too many wrong PINs. Try again later." };
    if (result === "wrong") return { error: "That PIN isn't right." };
  }
  const name = String(fd.get("name") ?? "").trim().slice(0, 100) || client.contact_name || client.name || "Client";
  await respondToQuote(q.id, q.client_id, String(fd.get("decision") ?? ""), name);
  revalidatePath(`/q/${token}`);
  revalidatePath("/app", "layout");
  return { done: true };
}

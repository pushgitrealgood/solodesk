"use server";

import { revalidatePath } from "next/cache";
import { respondToQuote } from "@/lib/quotes";
import { isToken } from "@/lib/share";
import { createAdminClient } from "@/lib/supabase/server";

/** Accept / decline from the quote's private link. */
export async function respondByLink(token: string, fd: FormData) {
  if (!isToken(token)) return;
  const { data: q } = await createAdminClient().from("quotes").select("id, client_id, clients(name, contact_name)").eq("share_token", token).maybeSingle();
  if (!q) return;
  const c = q.clients as unknown as { name: string; contact_name: string } | null;
  const name = String(fd.get("name") ?? "").trim().slice(0, 100) || c?.contact_name || c?.name || "Client";
  await respondToQuote(q.id, q.client_id, String(fd.get("decision") ?? ""), name);
  revalidatePath(`/q/${token}`);
  revalidatePath("/app", "layout");
}

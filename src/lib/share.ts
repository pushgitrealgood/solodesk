import "server-only";
import { createAdminClient, getUserId } from "@/lib/supabase/server";

/** Records that the client opened a private link (not when you, the owner, are looking). */
export async function recordView(table: "invoices" | "quotes", row: { id: string; owner_id: string; view_count: number }) {
  if ((await getUserId()) === row.owner_id) return;
  await createAdminClient().from(table).update({ view_count: row.view_count + 1, viewed_at: new Date().toISOString() }).eq("id", row.id);
}

export const isToken = (t: string) => /^[a-f0-9]{32}$/.test(t);

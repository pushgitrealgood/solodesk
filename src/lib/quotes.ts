import "server-only";
import { createAdminClient } from "@/lib/supabase/server";
import type { InvoiceItem } from "@/lib/types";

/**
 * The client accepts or declines a sent quote (from their client page or the quote's private link).
 * Accepting starts the project (itemised when the quote has several lines) and, with a deposit, sends the deposit invoice.
 */
export async function respondToQuote(quoteId: string, clientId: string, decision: string, name: string) {
  const db = createAdminClient();
  const { data: quote } = await db.from("quotes").select("*").eq("id", quoteId).eq("client_id", clientId).eq("status", "sent").maybeSingle();
  if (!quote || (decision !== "accepted" && decision !== "declined")) return false;
  const now = new Date().toISOString();
  if (decision === "declined") {
    await db.from("quotes").update({ status: "declined", accepted_by: name, responded_at: now }).eq("id", quoteId);
    return true;
  }
  const owner = quote.owner_id as string;
  const total = Number(quote.total);
  const items = (quote.items as InvoiceItem[]) ?? [];
  const pricing = items.length > 1 ? { pricing: "items", items, quote: total } : { pricing: "fixed", quote: total };

  let projectId = quote.project_id as string | null;
  if (projectId) await db.from("projects").update({ status: "active", ...pricing }).eq("id", projectId).eq("owner_id", owner);
  else {
    const { data: p } = await db.from("projects").insert({ owner_id: owner, client_id: clientId, name: quote.title, status: "active", shared: true, ...pricing }).select("id").single();
    projectId = p?.id ?? null;
  }
  await db.from("quotes").update({ status: "accepted", accepted_by: name, responded_at: now, project_id: projectId }).eq("id", quoteId);

  if (quote.deposit_percent > 0 && total > 0) {
    const [{ data: number }, { data: biz }] = await Promise.all([
      db.rpc("take_invoice_number_for", { owner }),
      db.from("businesses").select("payment_terms_days").eq("owner_id", owner).maybeSingle(),
    ]);
    const amount = Math.round(total * quote.deposit_percent) / 100;
    const issue = new Date();
    if (number)
      await db.from("invoices").insert({
        owner_id: owner,
        client_id: clientId,
        project_id: projectId,
        number,
        status: "sent",
        issue_date: issue.toISOString().slice(0, 10),
        due_date: new Date(issue.getTime() + (biz?.payment_terms_days ?? 14) * 86_400_000).toISOString().slice(0, 10),
        items: [{ description: `Deposit (${quote.deposit_percent}%) for ${quote.title}, quote ${quote.number}`, quantity: 1, unit_price: amount }],
        total: amount,
      });
  }
  return true;
}

import "server-only";
import { createAdminClient } from "@/lib/supabase/server";
import type { InvoiceItem } from "@/lib/types";

/**
 * The client accepts or declines a sent quote (from their client page or the quote's private link).
 * Accepting starts the project (itemised when the quote has several lines) and, with a deposit, sends the deposit invoice.
 */
export async function respondToQuote(quoteId: string, clientId: string, decision: string, name: string) {
  if (decision !== "accepted" && decision !== "declined") return false;
  const db = createAdminClient();
  const now = new Date().toISOString();
  // claim it in one conditional update, so a double click or two tabs can't start two projects / deposit invoices
  const { data: quote } = await db
    .from("quotes")
    .update({ status: decision, accepted_by: name, responded_at: now })
    .eq("id", quoteId)
    .eq("client_id", clientId)
    .eq("status", "sent")
    .select("*")
    .maybeSingle();
  if (!quote) return false;
  if (decision === "declined") return true;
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
  if (projectId !== quote.project_id) await db.from("quotes").update({ project_id: projectId }).eq("id", quoteId);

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

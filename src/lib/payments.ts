import "server-only";
import { createAdminClient } from "@/lib/supabase/server";

/** Marks an invoice paid and adds its income (as "Paid" does by hand). Used when a card payment comes in. */
export async function markInvoicePaid(invoiceId: string, paidDate = new Date().toISOString().slice(0, 10)) {
  const db = createAdminClient();
  const { data: inv } = await db.from("invoices").update({ status: "paid", paid_date: paidDate }).eq("id", invoiceId).neq("status", "paid").select("id, owner_id, number, total, client_id, project_id").maybeSingle();
  if (!inv || Number(inv.total) <= 0) return;
  await db.from("transactions").upsert(
    {
      owner_id: inv.owner_id,
      invoice_id: inv.id,
      kind: "income",
      date: paidDate,
      amount: inv.total,
      category: "Client work",
      description: `Invoice ${inv.number} (paid by card)`,
      client_id: inv.client_id,
      project_id: inv.project_id,
    },
    { onConflict: "invoice_id" },
  );
}

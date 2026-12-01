import Link from "next/link";
import { InvoiceBadge } from "@/components/badges";
import { Submit } from "@/components/ui";
import { date, money, money0 } from "@/lib/format";
import { requireUser } from "@/lib/supabase/server";
import type { Invoice } from "@/lib/types";
import { createInvoice } from "../actions";

export const metadata = { title: "Invoices" };

export default async function InvoicesPage() {
  const { supabase } = await requireUser();
  const [{ data: invoices }, { data: clients }] = await Promise.all([
    supabase.from("invoices").select("*").order("issue_date", { ascending: false }).order("number", { ascending: false }).returns<Invoice[]>(),
    supabase.from("clients").select("id, name").order("name"),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const clientName = (id: string | null) => clients?.find((c) => c.id === id)?.name ?? "";
  const sent = (invoices ?? []).filter((i) => i.status === "sent");
  const overdue = sent.filter((i) => i.due_date < today);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="h1 mr-auto">Invoices</h1>
        <form action={createInvoice} className="flex gap-2">
          <select name="client_id" className="input" aria-label="Client">
            <option value="">Choose a client…</option>
            {(clients ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <Submit className="btn shrink-0" pendingText="Creating…">
            New invoice
          </Submit>
        </form>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card">
          <p className="label">Waiting to be paid</p>
          <p className="text-2xl font-bold">{money0(sent.reduce((s, i) => s + Number(i.total), 0))}</p>
        </div>
        <div className="card">
          <p className="label">Overdue</p>
          <p className={`text-2xl font-bold ${overdue.length ? "text-bad" : ""}`}>{money0(overdue.reduce((s, i) => s + Number(i.total), 0))}</p>
        </div>
        <div className="card">
          <p className="label">Drafts</p>
          <p className="text-2xl font-bold">{(invoices ?? []).filter((i) => i.status === "draft").length}</p>
        </div>
      </div>

      <div className="card overflow-x-auto p-0">
        {invoices?.length ? (
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted uppercase">
              <tr className="border-b border-line">
                <th className="px-5 py-3 font-semibold">Number</th>
                <th className="py-3 font-semibold">Client</th>
                <th className="py-3 font-semibold">Issued</th>
                <th className="py-3 font-semibold">Due</th>
                <th className="py-3 text-right font-semibold">Total</th>
                <th className="px-5 py-3 text-right font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {invoices.map((i) => (
                <tr key={i.id} className="hover:bg-paper">
                  <td className="px-5 py-3 font-semibold">
                    <Link href={`/app/invoices/${i.id}`} className="hover:text-brand">
                      {i.number}
                    </Link>
                  </td>
                  <td className="py-3">{clientName(i.client_id)}</td>
                  <td className="py-3 text-muted">{date(i.issue_date)}</td>
                  <td className="py-3 text-muted">{i.status === "paid" ? `paid ${date(i.paid_date)}` : date(i.due_date)}</td>
                  <td className="py-3 text-right">{money(i.total)}</td>
                  <td className="px-5 py-3 text-right">
                    <InvoiceBadge status={i.status} dueDate={i.due_date} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="p-5 text-sm text-muted">No invoices yet.</p>
        )}
      </div>
    </div>
  );
}

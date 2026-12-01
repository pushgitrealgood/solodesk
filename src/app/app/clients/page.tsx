import Link from "next/link";
import { ClientsTable, type ClientRow } from "@/components/ClientsTable";
import { requireUser } from "@/lib/supabase/server";
import { currentTaxYear, taxYear } from "@/lib/tax";

export const metadata = { title: "Clients" };

export default async function ClientsPage() {
  const { supabase } = await requireUser();
  const year = taxYear(currentTaxYear());
  const [{ data: clients }, { data: projects }, { data: unpaid }, { data: income }] = await Promise.all([
    supabase.from("clients").select("id, name, contact_name, email, status, pin_hash").order("name"),
    supabase.from("projects").select("client_id").in("status", ["enquiry", "quoted", "active"]),
    supabase.from("invoices").select("client_id, total").eq("status", "sent"),
    supabase.from("transactions").select("client_id, amount").eq("kind", "income").gte("date", year.from).lte("date", year.to),
  ]);
  const rows: ClientRow[] = (clients ?? []).map((c) => {
    const owed = (unpaid ?? []).filter((i) => i.client_id === c.id);
    return {
      id: c.id,
      name: c.name,
      contact: c.contact_name,
      email: c.email,
      status: c.status,
      openProjects: (projects ?? []).filter((p) => p.client_id === c.id).length,
      unpaidCount: owed.length,
      unpaid: owed.reduce((s, i) => s + Number(i.total), 0),
      paidThisYear: (income ?? []).filter((t) => t.client_id === c.id).reduce((s, t) => s + Number(t.amount), 0),
      portalOn: !!c.pin_hash,
    };
  });
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="h1 mr-auto">Clients</h1>
        <Link href="/app/clients/new" className="btn">
          + New client
        </Link>
      </div>
      <ClientsTable rows={rows} />
    </div>
  );
}

import Link from "next/link";
import { ClientBadge } from "@/components/badges";
import { ClientFields } from "@/components/ClientFields";
import { Submit } from "@/components/ui";
import { money0 } from "@/lib/format";
import { requireUser } from "@/lib/supabase/server";
import { currentTaxYear, taxYear } from "@/lib/tax";
import type { Client, ClientStatus } from "@/lib/types";
import { createClient } from "../actions";

export const metadata = { title: "Clients" };

export default async function ClientsPage({ searchParams }: PageProps<"/app/clients">) {
  const { supabase } = await requireUser();
  const { show } = await searchParams;
  const filter = (["lead", "active", "past"] as const).includes(show as ClientStatus) ? (show as ClientStatus) : null;
  const year = taxYear(currentTaxYear());
  const [{ data: clients }, { data: income }, { data: projects }] = await Promise.all([
    supabase.from("clients").select("*").order("name").returns<Client[]>(),
    supabase.from("transactions").select("client_id, amount").eq("kind", "income").gte("date", year.from).lte("date", year.to),
    supabase.from("projects").select("client_id, status").in("status", ["enquiry", "quoted", "active"]),
  ]);
  const earned = (id: string) => (income ?? []).filter((t) => t.client_id === id).reduce((s, t) => s + Number(t.amount), 0);
  const open = (id: string) => (projects ?? []).filter((p) => p.client_id === id).length;
  const shown = (clients ?? []).filter((c) => !filter || c.status === filter);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="h1 mr-auto">Clients</h1>
          {[
            ["", "All"],
            ["lead", "Leads"],
            ["active", "Active"],
            ["past", "Past"],
          ].map(([v, l]) => (
            <Link key={v} href={v ? `/app/clients?show=${v}` : "/app/clients"} className={`pill py-1 ${(filter ?? "") === v ? "bg-ink text-white" : "bg-white text-muted ring-1 ring-line"}`}>
              {l}
            </Link>
          ))}
        </div>
        <div className="card p-0">
          {shown.length ? (
            <ul className="divide-y divide-line">
              {shown.map((c) => (
                <li key={c.id}>
                  <Link href={`/app/clients/${c.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 hover:bg-paper">
                    <span className="font-semibold">{c.name}</span>
                    {c.contact_name && <span className="text-sm text-muted">{c.contact_name}</span>}
                    <span className="ml-auto flex items-center gap-3 text-sm text-muted">
                      {open(c.id) > 0 && <span>{open(c.id)} open</span>}
                      {earned(c.id) > 0 && <span>{money0(earned(c.id))} this year</span>}
                      <ClientBadge status={c.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-sm text-muted">{clients?.length ? "No clients here." : "Add your first client to get going."}</p>
          )}
        </div>
      </div>
      <form action={createClient} className="card h-fit space-y-4">
        <h2 className="h2">Add a client</h2>
        <ClientFields />
        <Submit>Add client</Submit>
      </form>
    </div>
  );
}

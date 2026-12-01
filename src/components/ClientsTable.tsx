"use client";

import Link from "next/link";
import { useState } from "react";
import { SortTable } from "./SortTable";

export type ClientRow = {
  id: string;
  name: string;
  contact: string;
  email: string;
  status: "lead" | "active" | "past";
  openProjects: number;
  unpaidCount: number;
  unpaid: number;
  paidThisYear: number;
  portalOn: boolean;
};

const gbp0 = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });
const STATUS = { active: "Active", lead: "Lead", past: "Past" } as const;
const TONE = { active: "bg-good-soft text-good", lead: "bg-brand-soft text-brand", past: "bg-line text-muted" } as const;

/** All clients: search, filter by status, sort by any column. */
export function ClientsTable({ rows }: { rows: ClientRow[] }) {
  const [q, setQ] = useState("");
  const [show, setShow] = useState<"current" | "lead" | "active" | "past" | "all">("current");
  const shown = rows.filter(
    (r) =>
      (show === "all" || (show === "current" ? r.status !== "past" : r.status === show)) &&
      (!q || `${r.name} ${r.contact} ${r.email}`.toLowerCase().includes(q.toLowerCase())),
  );
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a client" aria-label="Find a client" className="input w-64" />
        <nav className="seg" aria-label="Show">
          {(
            [
              ["current", "Current"],
              ["active", "Active"],
              ["lead", "Leads"],
              ["past", "Past"],
              ["all", "All"],
            ] as const
          ).map(([v, l]) => (
            <button key={v} type="button" onClick={() => setShow(v)} aria-current={show === v ? "true" : undefined}>
              {l}
            </button>
          ))}
        </nav>
      </div>
      {shown.length ? (
        <SortTable
          columns={[{ label: "Client" }, { label: "Status" }, { label: "Open projects", right: true }, { label: "Unpaid", right: true }, { label: "Paid this year", right: true, className: "hidden sm:table-cell" }]}
          initial={0}
          initialDir="asc"
          rows={shown.map((r) => ({
            key: r.id,
            sort: [r.name.toLowerCase(), r.status, r.openProjects, r.unpaid, r.paidThisYear],
            cells: [
              <Link key="n" href={`/app/clients/${r.id}`} className="block hover:text-brand">
                <span className="font-medium">{r.name}</span>
                {(r.contact || r.email) && <span className="block text-xs text-muted">{[r.contact, r.email].filter(Boolean).join(" · ")}</span>}
              </Link>,
              <span key="s" className={`pill ${TONE[r.status]}`}>{STATUS[r.status]}</span>,
              r.openProjects || <span key="o" className="text-muted">—</span>,
              r.unpaidCount ? (
                <span key="u" className="text-warn">
                  {gbp0.format(r.unpaid)} <span className="text-xs">({r.unpaidCount})</span>
                </span>
              ) : (
                <span key="u" className="text-muted">—</span>
              ),
              r.paidThisYear ? gbp0.format(r.paidThisYear) : <span key="p" className="text-muted">—</span>,
            ],
          }))}
        />
      ) : (
        <p className="text-sm text-muted">{rows.length ? "No clients match." : "No clients yet."}</p>
      )}
    </div>
  );
}

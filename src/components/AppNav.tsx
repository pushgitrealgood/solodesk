"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { SectionDef } from "@/lib/sections";
import { SectionNav } from "./SectionNav";

const ICONS: Record<string, string> = {
  home: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",
  invoices: "M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7",
  money: "M3 7h18v10H3zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5",
  tax: "M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21zM10 8h4M10 12h4M10 16h2",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4",
  plus: "M12 5v14M5 12h14",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-4-4",
};

export const Icon = ({ name, className = "size-4" }: { name: string; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    <path d={ICONS[name]} />
  </svg>
);

const item = "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[15px] md:py-1.5 md:text-sm";
const on = "bg-white font-semibold text-ink shadow-[0_0_0_1px_var(--color-line)]";
const off = "text-muted hover:bg-white/70 hover:text-ink";

export type NavClient = { id: string; name: string; status: "lead" | "active" | "past"; owed: number };

/** The sidebar: the overview (with jump links to its sections) and the client list, which is the CRM. */
export function AppNav({
  clients,
  overview,
  client,
}: {
  clients: NavClient[];
  overview: { sections: SectionDef[]; hidden: string[] };
  client: { sections: SectionDef[]; hidden: string[] };
}) {
  const path = usePathname();
  const [q, setQ] = useState("");
  const [showPast, setShowPast] = useState(false);
  const match = (c: NavClient) => !q || c.name.toLowerCase().includes(q.toLowerCase());
  const groups: [string, NavClient[]][] = [
    ["Clients", clients.filter((c) => c.status === "active" && match(c))],
    ["Leads", clients.filter((c) => c.status === "lead" && match(c))],
    ["Past", clients.filter((c) => c.status === "past" && match(c) && (showPast || q || path === `/app/clients/${c.id}`))],
  ];
  const pastCount = clients.filter((c) => c.status === "past").length;

  return (
    <nav className="flex min-h-0 flex-1 flex-col gap-4 text-sm">
      <div className="space-y-0.5">
        <Link href="/app" className={`${item} ${path === "/app" ? on : off}`}>
          <Icon name="home" className={`size-4 ${path === "/app" ? "text-brand" : ""}`} /> Overview
        </Link>
        <div className="pl-2">
          <SectionNav scope="overview" sections={overview.sections} hidden={overview.hidden} base="/app" onPage={path === "/app"} />
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        <div className="mb-1.5 flex items-center gap-1.5 px-1">
          <label className="relative flex-1">
            <Icon name="search" className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Find a client"
              aria-label="Find a client"
              className="w-full rounded-md border border-line bg-white py-1 pr-2 pl-7 text-sm outline-none focus:border-brand"
            />
          </label>
          <Link href="/app/clients/new" title="New client" aria-label="New client" className="grid size-7 shrink-0 place-items-center rounded-md bg-go text-white hover:bg-go-dark">
            <Icon name="plus" className="size-4" />
          </Link>
        </div>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
          {groups.map(([label, list]) =>
            list.length ? (
              <div key={label}>
                <p className="px-2.5 pt-1 pb-0.5 text-xs font-medium text-muted">{label}</p>
                {list.map((c) => {
                  const active = path === `/app/clients/${c.id}`;
                  return (
                    <div key={c.id}>
                      <Link href={`/app/clients/${c.id}`} className={`${item} md:py-1 ${active ? on : off}`}>
                        <span className="truncate">{c.name}</span>
                        {c.owed > 0 && <span className="ml-auto size-1.5 shrink-0 rounded-full bg-warn" title="Has unpaid invoices" />}
                      </Link>
                      {active && (
                        <div className="mt-0.5 mb-1 pl-2">
                          <SectionNav scope="client" sections={client.sections} hidden={client.hidden} onPage />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : null,
          )}
          {!clients.length && <p className="px-2.5 text-muted">No clients yet.</p>}
          {pastCount > 0 && !q && (
            <button type="button" onClick={() => setShowPast(!showPast)} className="px-2.5 text-xs text-muted hover:text-ink">
              {showPast ? "Hide past clients" : `Show past clients (${pastCount})`}
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}

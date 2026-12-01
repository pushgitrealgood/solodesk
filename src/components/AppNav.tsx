"use client";

import { Icon } from "./Icon";
import { PinButton } from "./PinButton";
export { Icon } from "./Icon";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { OVERVIEW_MATCH, OVERVIEW_PATH, type SectionDef } from "@/lib/sections";
import { SectionNav } from "./SectionNav";

const item = "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[15px] md:py-1.5 md:text-sm";
const on = "bg-white font-semibold text-ink shadow-[0_0_0_1px_var(--color-line)]";
const off = "text-muted hover:bg-white/70 hover:text-ink";

/** The sidebar: Home, Clients, then the pages you can reorder or hide (Diary, Money, Time). */
export function AppNav({ overview, pinned = [] }: { overview: { sections: SectionDef[]; hidden: string[] }; pinned?: { id: string; name: string; client: string }[] }) {
  const path = usePathname();
  const clientsActive = path.startsWith("/app/clients") || path.startsWith("/app/projects");
  return (
    <nav className="flex min-h-0 flex-1 flex-col gap-0.5 text-sm">
      <Link href="/app" className={`${item} ${path === "/app" ? on : off}`}>
        <Icon name="home" className={`size-4 ${path === "/app" ? "text-brand" : ""}`} /> Home
      </Link>
      <Link href="/app/clients" className={`${item} ${clientsActive ? on : off}`}>
        <Icon name="clients" className={`size-4 ${clientsActive ? "text-brand" : ""}`} /> Clients
      </Link>
      <SectionNav scope="overview" sections={overview.sections} hidden={overview.hidden} paths={OVERVIEW_PATH} match={OVERVIEW_MATCH} />
      {pinned.length > 0 && (
        <div className="mt-4 min-h-0 overflow-y-auto">
          <p className="px-2.5 pb-1 text-xs font-medium text-muted">Pinned</p>
          <ul className="space-y-px">
            {pinned.map((p) => {
              const active = path.startsWith(`/app/projects/${p.id}`);
              return (
                <li key={p.id} className="group relative">
                  <Link href={`/app/projects/${p.id}`} className={`${item} pr-9 ${active ? on : off}`} title={`${p.name} · ${p.client}`}>
                    <span className="size-1.5 shrink-0 rounded-full bg-brand" />
                    <span className="min-w-0">
                      <span className="block truncate">{p.name}</span>
                      {p.client && <span className="block truncate text-xs font-normal text-muted">{p.client}</span>}
                    </span>
                  </Link>
                  <PinButton projectId={p.id} pinned compact />
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </nav>
  );
}

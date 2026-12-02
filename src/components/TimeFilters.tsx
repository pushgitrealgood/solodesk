"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Client / project filters for the Time page (kept alongside the period). */
export function TimeFilters({ clients, projects }: { clients: { id: string; name: string }[]; projects: { id: string; name: string; client_id: string | null }[] }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const client = sp.get("client") ?? "";
  const project = sp.get("project") ?? "";
  const go = (k: string, v: string, also?: Record<string, string>) => {
    const next = new URLSearchParams(sp.toString());
    if (v) next.set(k, v);
    else next.delete(k);
    for (const [a, b] of Object.entries(also ?? {})) {
      if (b) next.set(a, b);
      else next.delete(a);
    }
    router.push(`${path}${next.toString() ? `?${next}` : ""}`);
  };
  const shownProjects = projects.filter((p) => !client || p.client_id === client);
  return (
    <div className="flex flex-wrap gap-2">
      <select className="input w-48" aria-label="Client" value={client} onChange={(e) => go("client", e.target.value, { project: "" })}>
        <option value="">All clients</option>
        {clients.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <select className="input w-56" aria-label="Project" value={project} onChange={(e) => go("project", e.target.value)}>
        <option value="">All projects</option>
        {shownProjects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </div>
  );
}

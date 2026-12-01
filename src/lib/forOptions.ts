/** Options for "who is this money for": nothing, a client in general, or one of their projects (grouped by client). */
export type ForOption = { value: string; label: string; group?: string };

export function forOptions(clients: { id: string; name: string }[], projects: { id: string; name: string; client_id: string | null }[]): ForOption[] {
  return [
    { value: "", label: "No client" },
    ...clients.flatMap((c) => [
      { value: `c:${c.id}`, label: `${c.name}: general`, group: c.name },
      ...projects.filter((p) => p.client_id === c.id).map((p) => ({ value: `p:${p.id}`, label: p.name, group: c.name })),
    ]),
  ];
}

export const forValue = (t: { client_id: string | null; project_id: string | null }) =>
  t.project_id ? `p:${t.project_id}` : t.client_id ? `c:${t.client_id}` : "";

"use client";

import { useState } from "react";
import { createInvoice } from "@/app/app/actions";
import { Submit } from "./ui";

/** Pick a client (and optionally one of their projects) and go straight into the new invoice. */
export function QuickInvoice({ clients, projects }: { clients: { id: string; name: string }[]; projects: { id: string; name: string; client_id: string | null }[] }) {
  const [client, setClient] = useState("");
  const theirs = projects.filter((p) => p.client_id === client);
  return (
    <form action={createInvoice} className="flex flex-wrap items-center gap-1.5">
      <select name="client_id" required value={client} onChange={(e) => setClient(e.target.value)} className="input w-48" aria-label="Client">
        <option value="">Invoice who?</option>
        {clients.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      {theirs.length > 0 && (
        <select name="project_id" className="input w-48" aria-label="Project (optional)" defaultValue="">
          <option value="">No project</option>
          {theirs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      )}
      <Submit className="btn" pendingText="Creating…">
        Create invoice
      </Submit>
    </form>
  );
}

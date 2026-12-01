"use client";

import { useActionState, useState } from "react";
import { addTransaction, importCsv, type ImportResult } from "@/app/app/actions";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/tax";
import { Submit } from "./ui";

export function AddTransaction({ clients }: { clients: { id: string; name: string }[] }) {
  const [kind, setKind] = useState<"income" | "expense">("expense");
  const categories = kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const [category, setCategory] = useState(categories[0].name);
  const hint = categories.find((c) => c.name === category)?.hint;
  return (
    <form action={addTransaction} className="card space-y-3">
      <div className="flex rounded-xl bg-paper p-1 text-sm font-semibold">
        {(["expense", "income"] as const).map((k) => (
          <label key={k} className={`flex-1 cursor-pointer rounded-lg py-1.5 text-center ${kind === k ? "bg-white shadow-sm" : "text-muted"}`}>
            <input
              type="radio"
              name="kind"
              value={k}
              className="sr-only"
              checked={kind === k}
              onChange={() => {
                setKind(k);
                setCategory((k === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES)[0].name);
              }}
            />
            {k === "income" ? "Money in" : "Money out"}
          </label>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="date">
            Date
          </label>
          <input id="date" name="date" type="date" required className="input" defaultValue={new Date().toISOString().slice(0, 10)} />
        </div>
        <div>
          <label className="label" htmlFor="amount">
            Amount (£)
          </label>
          <input id="amount" name="amount" inputMode="decimal" required className="input" placeholder="0.00" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="category">
          Category
        </label>
        <select id="category" name="category" className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </select>
        {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      </div>
      <div>
        <label className="label" htmlFor="description">
          What for
        </label>
        <input id="description" name="description" className="input" placeholder={kind === "income" ? "e.g. Wedding stationery" : "e.g. Adobe subscription"} />
      </div>
      {kind === "income" && clients.length > 0 && (
        <div>
          <label className="label" htmlFor="client_id">
            Client
          </label>
          <select id="client_id" name="client_id" className="input">
            <option value="">—</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <Submit>Add</Submit>
    </form>
  );
}

export function ImportCsv() {
  const [state, action] = useActionState<ImportResult | null, FormData>(importCsv, null);
  return (
    <form action={action} className="card space-y-3">
      <h2 className="h2">Import a bank statement</h2>
      <p className="text-sm text-muted">
        Download a CSV from your business account and drop it here. Money in is added as Client work and money out as Other, so you can sort them after.
        Lines you&apos;ve already imported are skipped.
      </p>
      <input name="file" type="file" accept=".csv,text/csv" required className="block w-full text-sm file:mr-3 file:rounded-xl file:border-0 file:bg-brand-soft file:px-3 file:py-2 file:font-semibold file:text-brand" />
      {state?.error && <p className="text-sm text-bad">{state.error}</p>}
      {state && !state.error && (
        <p className="text-sm text-good">
          Added {state.added} {state.added === 1 ? "line" : "lines"}
          {state.skipped ? `, skipped ${state.skipped} already here` : ""}.
        </p>
      )}
      <Submit className="btn-quiet" pendingText="Importing…">
        Import
      </Submit>
    </form>
  );
}

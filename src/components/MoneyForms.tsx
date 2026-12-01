"use client";

import { useActionState, useState } from "react";
import { addTransaction, importCsv, type ImportResult } from "@/app/app/actions";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/tax";
import { Submit } from "./ui";

/** One-line entry, Harvest-style: in/out, date, amount, category, what for, add. */
export function AddTransaction({ clients }: { clients: { id: string; name: string }[] }) {
  const [kind, setKind] = useState<"income" | "expense">("expense");
  const categories = kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const [category, setCategory] = useState(categories[0].name);
  const hint = categories.find((c) => c.name === category)?.hint;
  // a form action resets the uncontrolled fields after each add
  return (
    <form action={addTransaction} className="rounded-md border border-line bg-paper p-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="seg shrink-0" role="radiogroup" aria-label="In or out">
          {(["expense", "income"] as const).map((k) => (
            <label key={k} aria-current={kind === k ? "true" : undefined} className="cursor-pointer">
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
              {k === "income" ? "In" : "Out"}
            </label>
          ))}
        </div>
        <input name="date" type="date" required aria-label="Date" className="input w-36" defaultValue={new Date().toISOString().slice(0, 10)} />
        <input name="amount" inputMode="decimal" required aria-label="Amount (£)" className="input w-24 text-right" placeholder="£0.00" />
        <select name="category" aria-label="Category" className="input w-48" value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </select>
        <input name="description" aria-label="What for" className="input min-w-40 flex-1" placeholder={kind === "income" ? "What for, e.g. Wedding stationery" : "What for, e.g. Adobe subscription"} />
        {kind === "income" && clients.length > 0 && (
          <select name="client_id" aria-label="Client" className="input w-40">
            <option value="">No client</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
        <Submit pendingText="Adding…">Add</Submit>
      </div>
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </form>
  );
}

export function ImportCsv() {
  const [state, action] = useActionState<ImportResult | null, FormData>(importCsv, null);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2 text-sm">
      <input name="file" type="file" accept=".csv,text/csv" required aria-label="Bank statement CSV" className="text-sm file:mr-2 file:rounded-md file:border file:border-edge file:bg-white file:px-2.5 file:py-1 file:text-sm" />
      <Submit className="btn-quiet" pendingText="Importing…">
        Import
      </Submit>
      {state?.error && <span className="text-bad">{state.error}</span>}
      {state && !state.error && (
        <span className="text-good">
          Added {state.added} {state.added === 1 ? "line" : "lines"}
          {state.skipped ? `, skipped ${state.skipped} already here` : ""}.
        </span>
      )}
    </form>
  );
}

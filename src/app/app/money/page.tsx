import Link from "next/link";
import { AddTransaction, ImportCsv } from "@/components/MoneyForms";
import { ActionButton, AutoSelect } from "@/components/ui";
import { date, money, money0 } from "@/lib/format";
import { requireUser } from "@/lib/supabase/server";
import { categoryBox, currentTaxYear, EXPENSE_CATEGORIES, INCOME_CATEGORIES, taxYear, yearFigures } from "@/lib/tax";
import type { Transaction } from "@/lib/types";
import { deleteTransaction, setTransactionCategory } from "../actions";

export const metadata = { title: "Money" };

export default async function MoneyPage({ searchParams }: PageProps<"/app/money">) {
  const { supabase } = await requireUser();
  const sp = await searchParams;
  const current = currentTaxYear();
  const startYear = Number(sp.year) >= 2000 && Number(sp.year) <= current ? Number(sp.year) : current;
  const view = sp.show === "income" || sp.show === "expense" ? sp.show : "all";
  const year = taxYear(startYear);
  const [{ data: txns }, { data: clients }] = await Promise.all([
    supabase.from("transactions").select("*").gte("date", year.from).lte("date", year.to).order("date", { ascending: false }).order("created_at", { ascending: false }).returns<Transaction[]>(),
    supabase.from("clients").select("id, name").neq("status", "past").order("name"),
  ]);
  const figures = yearFigures(startYear, txns ?? []);
  const shown = (txns ?? []).filter((t) => view === "all" || t.kind === view);
  const options = (kind: "income" | "expense") =>
    (kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => ({ value: c.name, label: c.name }));
  const href = (y: number, s = view) => `/app/money?year=${y}${s !== "all" ? `&show=${s}` : ""}`;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="h1 mr-auto">Money</h1>
          <Link href={href(startYear - 1)} className="btn-quiet px-2.5 py-1" aria-label="Previous tax year">
            ←
          </Link>
          <span className="text-sm font-semibold">{year.label}</span>
          {startYear < current && (
            <Link href={href(startYear + 1)} className="btn-quiet px-2.5 py-1" aria-label="Next tax year">
              →
            </Link>
          )}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="card">
            <p className="label">In</p>
            <p className="text-xl font-bold text-good">{money0(figures.income)}</p>
          </div>
          <div className="card">
            <p className="label">Out</p>
            <p className="text-xl font-bold">{money0(figures.expenses)}</p>
          </div>
          <div className="card">
            <p className="label">Profit</p>
            <p className="text-xl font-bold">{money0(figures.profit)}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {(["all", "income", "expense"] as const).map((s) => (
            <Link key={s} href={href(startYear, s)} className={`pill py-1 ${view === s ? "bg-ink text-white" : "bg-white text-muted ring-1 ring-line"}`}>
              {{ all: "Everything", income: "Money in", expense: "Money out" }[s]}
            </Link>
          ))}
        </div>
        <div className="card overflow-x-auto p-0">
          {shown.length ? (
            <table className="w-full text-sm">
              <tbody className="divide-y divide-line">
                {shown.map((t) => (
                  <tr key={t.id} className="group">
                    <td className="py-2 pl-5 whitespace-nowrap text-muted">{date(t.date)}</td>
                    <td className="max-w-56 truncate px-3 py-2" title={t.description}>
                      {t.description || <span className="text-muted">—</span>}
                    </td>
                    <td className="py-2">
                      {t.invoice_id ? (
                        <Link href={`/app/invoices/${t.invoice_id}`} className="text-muted hover:text-brand">
                          {t.category} (invoice)
                        </Link>
                      ) : (
                        <AutoSelect label="Category" value={t.category} options={options(t.kind)} onSave={setTransactionCategory.bind(null, t.id)} className="input w-48 py-1 text-xs" />
                      )}
                    </td>
                    <td className="hidden px-3 py-2 text-xs text-muted sm:table-cell">box {categoryBox(t.kind, t.category)}</td>
                    <td className={`px-3 py-2 text-right font-semibold whitespace-nowrap ${t.kind === "income" ? "text-good" : ""}`}>
                      {t.kind === "income" ? "+" : "−"}
                      {money(t.amount)}
                    </td>
                    <td className="w-10 pr-3">
                      {!t.invoice_id && (
                        <span className="opacity-0 transition group-hover:opacity-100">
                          <ActionButton action={deleteTransaction.bind(null, t.id)} confirmText="Delete this line?">
                            ✕
                          </ActionButton>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="p-5 text-sm text-muted">Nothing in {year.label} yet. Add money in and out on the right, or import a bank statement.</p>
          )}
        </div>
      </div>
      <div className="space-y-6">
        <AddTransaction clients={clients ?? []} />
        <ImportCsv />
      </div>
    </div>
  );
}

import "server-only";
import { zipSync, strToU8 } from "fflate";
import type { createClient } from "@/lib/supabase/server";
import { categoryBox, companyYear, corporationTax, estimateTax, SA103S_BOXES, taxYear, yearFigures } from "@/lib/tax";
import type { Business, Invoice, Transaction } from "@/lib/types";

type Db = Awaited<ReturnType<typeof createClient>>;

const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  // guard against spreadsheet formulas in exported text
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
export const csv = (rows: unknown[][]) => rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";

/** The period an export covers: a tax year (sole trader) or the company's financial year (limited).
 *  label is for file names (tax-year-2026-27), title for people (Tax year 2026/27). */
export function exportPeriod(business: Pick<Business, "business_type" | "year_end_month"> | null, startYear: number) {
  if (business?.business_type === "limited") {
    const cy = companyYear(business.year_end_month ?? 3, `${startYear + 1}-${String(business.year_end_month ?? 3).padStart(2, "0")}-01`);
    return { from: cy.from, to: cy.to, label: cy.label.replace("year to ", "year-to-").replace(/ /g, "-"), title: cy.label.charAt(0).toUpperCase() + cy.label.slice(1) };
  }
  const y = taxYear(startYear);
  return { from: y.from, to: y.to, label: `tax-year-${y.label.replace("/", "-")}`, title: `Tax year ${y.label}` };
}

export async function buildExport(db: Db, userId: string, startYear: number) {
  const { data: business } = await db.from("businesses").select("*").eq("owner_id", userId).maybeSingle<Business>();
  const period = exportPeriod(business, startYear);
  const [{ data: invoices }, { data: txns }, { data: clients }, { data: projects }] = await Promise.all([
    db.from("invoices").select("*").gte("issue_date", period.from).lte("issue_date", period.to).order("issue_date").returns<Invoice[]>(),
    db.from("transactions").select("*").gte("date", period.from).lte("date", period.to).order("date").returns<Transaction[]>(),
    db.from("clients").select("id, name"),
    db.from("projects").select("id, name"),
  ]);
  const clientName = (id: string | null) => clients?.find((c) => c.id === id)?.name ?? "";
  const projectName = (id: string | null) => projects?.find((p) => p.id === id)?.name ?? "";

  const invoicesCsv = csv([
    ["Number", "Client", "Project", "Issued", "Due", "Status", "Paid on", "Total (£)", "Lines"],
    ...(invoices ?? []).map((i) => [i.number, clientName(i.client_id), projectName(i.project_id), i.issue_date, i.due_date, i.status, i.paid_date ?? "", Number(i.total).toFixed(2), i.items.map((l) => `${l.quantity} × ${l.description} @ ${l.unit_price}`).join("; ")]),
  ]);
  const receiptName = (t: Transaction) => (t.receipt_path ? `receipts/${t.date}-${t.id.slice(0, 8)}-${t.receipt_path.split("/").pop()!.replace(/^[0-9a-f-]{36}-/, "")}` : "");
  const moneyCsv = csv([
    ["Date", "In / out", "Amount (£)", "Category", "SA103 box", "What for", "Client", "Project", "Invoice", "Receipt file"],
    ...(txns ?? []).map((t) => [t.date, t.kind === "income" ? "In" : "Out", Number(t.amount).toFixed(2), t.category, categoryBox(t.kind, t.category), t.description, clientName(t.client_id), projectName(t.project_id), invoices?.find((i) => i.id === t.invoice_id)?.number ?? "", receiptName(t)]),
  ]);

  let summary: unknown[][];
  if (business?.business_type === "limited") {
    const income = (txns ?? []).filter((t) => t.kind === "income").reduce((s, t) => s + Number(t.amount), 0);
    const costs = (txns ?? []).filter((t) => t.kind === "expense").reduce((s, t) => s + Number(t.amount), 0);
    const ct = corporationTax(income - costs);
    summary = [["Limited company", period.label], ["Money in", income.toFixed(2)], ["Money out", costs.toFixed(2)], ["Profit", ct.profit.toFixed(2)], ["Corporation Tax (estimate)", ct.tax.toFixed(2)], ["Rate", ct.band]];
  } else {
    const f = yearFigures(startYear, txns ?? []);
    const est = estimateTax(f.bestProfit, business?.student_loan_plan ?? null);
    summary = [
      ["Self Assessment, self-employment (short) SA103S", taxYear(startYear).label],
      ["Box", "Description", "£"],
      ...[9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((b) => [b, SA103S_BOXES[b], (f.boxes[b] ?? 0).toFixed(2)]),
      ["", "Net profit", f.profit.toFixed(2)],
      ["", f.tradingAllowanceBetter ? "Trading allowance is better than expenses: profit using it" : "", f.tradingAllowanceBetter ? f.bestProfit.toFixed(2) : ""],
      [],
      ["Estimate", "Income tax", est.incomeTax.toFixed(2)],
      ["", "Class 4 NI", est.class4.toFixed(2)],
      ["", "Student loan", est.studentLoan.toFixed(2)],
      ["", "Total", est.total.toFixed(2)],
    ];
  }
  const summaryCsv = csv(summary);

  return { period, business, txns: txns ?? [], invoicesCsv, moneyCsv, summaryCsv, receiptName };
}

/** Every receipt in the period, downloaded from storage into a zip folder. */
export async function receiptFiles(db: Db, txns: Transaction[], receiptName: (t: Transaction) => string) {
  const files: Record<string, Uint8Array> = {};
  for (const t of txns.filter((x) => x.receipt_path)) {
    const { data } = await db.storage.from("files").download(t.receipt_path!);
    if (data) files[receiptName(t)] = new Uint8Array(await data.arrayBuffer());
  }
  return files;
}

export const zip = (files: Record<string, Uint8Array | string>) =>
  zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, typeof v === "string" ? strToU8(v) : v])), { level: 6 });

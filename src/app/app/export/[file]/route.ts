import { buildExport, csv, receiptFiles, zip } from "@/lib/exporter";
import { mtdCsvRows, mtdFigures, mtdQuarters } from "@/lib/mtd";
import type { Business, Transaction } from "@/lib/types";
import { createClient, getUserId } from "@/lib/supabase/server";
import { can } from "@/lib/plans";
import { currentTaxYear } from "@/lib/tax";

const FILES = ["invoices.csv", "money.csv", "tax-summary.csv", "receipts.zip", "everything.zip", "hmrc-quarterly-update.csv"];

/** Downloads for your accountant: /app/export/<file>?year=2026 */
export async function GET(req: Request, { params }: RouteContext<"/app/export/[file]">) {
  const { file } = await params;
  const userId = await getUserId();
  if (!userId || !FILES.includes(file)) return new Response("Not found", { status: 404 });
  const year = Number(new URL(req.url).searchParams.get("year")) || currentTaxYear();
  const db = await createClient();
  const { data: plan } = await db.from("businesses").select("plan, plan_status").eq("owner_id", userId).maybeSingle();
  if (!can(plan, "export")) return Response.redirect(new URL("/app/billing?limit=export", req.url));
  if (file === "hmrc-quarterly-update.csv") return mtdCsv(db, userId, year, Number(new URL(req.url).searchParams.get("q")));
  const x = await buildExport(db, userId, year);
  const name = (f: string) => `deskpop-${x.period.label}-${f}`;
  const send = (body: BodyInit, type: string, f: string) =>
    new Response(body, { headers: { "Content-Type": type, "Content-Disposition": `attachment; filename="${name(f)}"`, "Cache-Control": "no-store" } });
  if (file === "invoices.csv") return send(x.invoicesCsv, "text/csv; charset=utf-8", file);
  if (file === "money.csv") return send(x.moneyCsv, "text/csv; charset=utf-8", file);
  if (file === "tax-summary.csv") return send(x.summaryCsv, "text/csv; charset=utf-8", file);
  const receipts = await receiptFiles(db, x.txns, x.receiptName);
  if (file === "receipts.zip") return send(zip(receipts) as unknown as BodyInit, "application/zip", file);
  return send(
    zip({ "invoices.csv": x.invoicesCsv, "money-in-and-out.csv": x.moneyCsv, "tax-summary.csv": x.summaryCsv, ...receipts }) as unknown as BodyInit,
    "application/zip",
    file,
  );
}

/** One quarter's Making Tax Digital update: year-to-date figures in HMRC's categories. */
async function mtdCsv(db: Awaited<ReturnType<typeof createClient>>, userId: string, startYear: number, n: number) {
  const { data: business } = await db.from("businesses").select("*").eq("owner_id", userId).maybeSingle<Business>();
  const q = mtdQuarters(startYear, !!business?.mtd_calendar)[Math.min(4, Math.max(1, Math.floor(n) || 1)) - 1];
  const { data: txns } = await db.from("transactions").select("kind, date, amount, category").gte("date", q.ytdFrom).lte("date", q.to).returns<Transaction[]>();
  const rows = mtdCsvRows({ business: business?.name || business?.your_name || "", startYear, q, figures: mtdFigures(txns ?? [], q.ytdFrom, q.to), calendar: !!business?.mtd_calendar });
  return new Response(csv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="deskpop-hmrc-update-${startYear}-${String(startYear + 1).slice(2)}-q${q.n}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

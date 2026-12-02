import { buildExport, receiptFiles, zip } from "@/lib/exporter";
import { createClient, getUserId } from "@/lib/supabase/server";
import { can } from "@/lib/plans";
import { currentTaxYear } from "@/lib/tax";

const FILES = ["invoices.csv", "money.csv", "tax-summary.csv", "receipts.zip", "everything.zip"];

/** Downloads for your accountant: /app/export/<file>?year=2026 */
export async function GET(req: Request, { params }: RouteContext<"/app/export/[file]">) {
  const { file } = await params;
  const userId = await getUserId();
  if (!userId || !FILES.includes(file)) return new Response("Not found", { status: 404 });
  const year = Number(new URL(req.url).searchParams.get("year")) || currentTaxYear();
  const db = await createClient();
  const { data: plan } = await db.from("businesses").select("plan, plan_status").eq("owner_id", userId).maybeSingle();
  if (!can(plan, "export")) return Response.redirect(new URL("/app/billing?limit=export", req.url));
  const x = await buildExport(db, userId, year);
  const name = (f: string) => `solodesk-${x.period.label}-${f}`;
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

import Link from "next/link";
import { AccountTabs } from "@/components/AccountTabs";
import { exportPeriod } from "@/lib/exporter";
import { can, PLANS, planFor } from "@/lib/plans";
import { requireUser } from "@/lib/supabase/server";
import { currentTaxYear } from "@/lib/tax";
import type { Business } from "@/lib/types";

export const metadata = { title: "Export" };

/** For your accountant: a year's invoices, money in and out (with receipt file names), the tax summary, and the receipts. */
export default async function ExportPage({ searchParams }: PageProps<"/app/export">) {
  const { supabase, userId } = await requireUser();
  const { data: business } = await supabase
    .from("businesses")
    .select("business_type, year_end_month, plan, plan_status")
    .eq("owner_id", userId)
    .maybeSingle<Pick<Business, "business_type" | "year_end_month" | "plan" | "plan_status">>();
  // without export on the plan the files redirect to billing, which a download link would save as an HTML file
  const allowed = can(business ?? null, "export");
  const upgrade = "/app/billing?limit=export";
  const current = currentTaxYear();
  const sp = await searchParams;
  const year = Number(sp.year) >= 2000 && Number(sp.year) <= current ? Number(sp.year) : current;
  const years = [current, current - 1, current - 2];
  const period = (y: number) => exportPeriod(business ?? null, y).title;
  const file = (f: string, label: string, note: string) => (
    <li className="flex flex-wrap items-center gap-3 border-b border-line py-3">
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{label}</span>
        <span className="block text-sm text-muted">{note}</span>
      </span>
      {allowed ? (
        <a href={`/app/export/${f}?year=${year}`} className="btn-quiet" download>
          Download
        </a>
      ) : (
        <Link href={upgrade} className="btn-quiet">
          Upgrade
        </Link>
      )}
    </li>
  );
  return (
    <div className="max-w-2xl space-y-5">
      <AccountTabs current="export" />
      <div>
        <h2 className="text-base font-semibold">Export for your accountant</h2>
        <p className="text-sm text-muted">Spreadsheet files (CSV) open in Excel, Numbers or Google Sheets.</p>
      </div>
      {!allowed && (
        <p className="rounded-md border border-line bg-paper p-3 text-sm">
          Exports are included on {PLANS[planFor("export")].name} and above.{" "}
          <Link href={upgrade} className="link">
            See plans
          </Link>
        </p>
      )}
      <nav className="seg" aria-label="Year">
        {years.map((y) => (
          <Link key={y} href={`/app/export?year=${y}`} aria-current={y === year ? "page" : undefined}>
            {period(y)}
          </Link>
        ))}
      </nav>
      <ul className="border-t border-line">
        {file("everything.zip", "Everything (zip)", "All of the below in one file")}
        {file("invoices.csv", "Invoices", "Every invoice issued: client, project, dates, status, total and lines")}
        {file("money.csv", "Money in and out", "Every line with category, tax box, client, project and its receipt file name")}
        {file("tax-summary.csv", business?.business_type === "limited" ? "Corporation Tax summary" : "Self Assessment summary", business?.business_type === "limited" ? "Profit and estimated Corporation Tax" : "Your SA103S boxes, profit and the tax estimate")}
        {file("receipts.zip", "Receipts", "Every receipt photo or PDF you attached, named by date")}
        {business?.business_type !== "limited" && (
          <li className="flex flex-wrap items-center gap-3 border-b border-line py-3">
            <span className="min-w-0 flex-1">
              <span className="block font-medium">HMRC quarterly updates (Making Tax Digital)</span>
              <span className="block text-sm text-muted">Year-to-date figures in HMRC&apos;s categories, one file per quarter, for MTD or bridging software</span>
            </span>
            <span className="flex gap-1.5">
              {[1, 2, 3, 4].map((q) => (
                allowed ? (
                  <a key={q} href={`/app/export/hmrc-quarterly-update.csv?year=${year}&q=${q}`} className="btn-quiet px-2.5" download>
                    Q{q}
                  </a>
                ) : (
                  <Link key={q} href={upgrade} className="btn-quiet px-2.5">
                    Q{q}
                  </Link>
                )
              ))}
            </span>
          </li>
        )}
      </ul>
    </div>
  );
}

import Link from "next/link";
import { CopyButton, Submit } from "@/components/ui";
import { date, money } from "@/lib/format";
import { MTD_FIELDS, MTD_STATUS, mtdFigures, mtdFocus, mtdKey, mtdQuarters, mtdStatus, type MtdQuarter } from "@/lib/mtd";
import { taxYear, type Txn } from "@/lib/tax";
import { setMtdSent } from "./actions";

/**
 * Tax → Making Tax Digital: the year's four quarterly updates (when, status, figures), the year-to-date figures to send for one
 * quarter in HMRC's categories (copy each, or download them), and "Mark sent".
 */
export function MtdQuarters({
  startYear,
  txns,
  calendar,
  signedUp,
  sent,
  today,
  focus,
  hrefFor,
  canExport,
  applies,
}: {
  startYear: number;
  txns: Txn[];
  calendar: boolean;
  signedUp: boolean;
  sent: Record<string, string>;
  today: string;
  /** ?mtdq= from the URL, if any. */
  focus?: number;
  hrefFor: (q: number) => string;
  canExport: boolean;
  /** One line on whether MTD applies to them. */
  applies: string;
}) {
  const quarters = mtdQuarters(startYear, calendar);
  const shown: MtdQuarter = quarters.find((q) => q.n === focus) ?? mtdFocus(quarters, today, sent, startYear);
  const ytd = mtdFigures(txns, shown.ytdFrom, shown.to);
  const download = canExport ? `/app/export/hmrc-quarterly-update.csv?year=${startYear}&q=${shown.n}` : "/app/billing?limit=export";
  const status = (q: MtdQuarter) => mtdStatus(q, today, !!sent[mtdKey(startYear, q.n)], signedUp);

  return (
    <div className="space-y-5 text-sm" id="mtd">
      <p className="text-muted">
        {applies} Each quarter you send HMRC your income and expenses so far this tax year. DeskPop works out the figures in HMRC&apos;s categories: copy them
        into your MTD software, or download them for bridging software.{" "}
        {!signedUp && (
          <Link href="/app/settings?tab=invoicing#tax-settings" className="link">
            Signed up? Put the deadlines in your diary
          </Link>
        )}
      </p>

      <div className="overflow-x-auto">
        <table className="tbl">
          <thead>
            <tr>
              <th>Quarter</th>
              <th>Period</th>
              <th>Send by</th>
              <th>Status</th>
              <th className="text-right">Income</th>
              <th className="text-right">Expenses</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {quarters.map((q) => {
              const f = mtdFigures(txns, q.from, q.to);
              const s = status(q);
              const isShown = q.n === shown.n;
              return (
                <tr key={q.n} className={isShown ? "bg-brand-soft/40" : ""}>
                  <td className="font-medium">Q{q.n}</td>
                  <td className="whitespace-nowrap text-muted">
                    {date(q.from)} – {date(q.to)}
                  </td>
                  <td className="whitespace-nowrap">{date(q.due)}</td>
                  <td>
                    <span className={`pill ${MTD_STATUS[s].tone}`}>{MTD_STATUS[s].label}</span>
                  </td>
                  <td className="text-right tabular-nums">{s === "upcoming" ? "" : money(f.income)}</td>
                  <td className="text-right tabular-nums">{s === "upcoming" ? "" : money(f.expenses)}</td>
                  <td className="text-right whitespace-nowrap">
                    {isShown ? (
                      <span className="text-xs text-muted">Figures below</span>
                    ) : (
                      s !== "upcoming" && (
                        <Link href={hrefFor(q.n)} scroll={false} className="text-xs font-medium text-brand hover:underline">
                          Show figures
                        </Link>
                      )
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="rounded-md border border-line p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-semibold">
              Q{shown.n} update · {taxYear(startYear).label}
            </p>
            <p className="text-xs text-muted">
              Year to date, {date(shown.ytdFrom)} to {date(shown.to)} · send by {date(shown.due)}
              {status(shown) === "open" && " · the quarter isn't over yet, so these figures will still change"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={download} className="btn" download={canExport || undefined}>
              Download for HMRC
            </a>
            {today > shown.to && (
              <form action={setMtdSent.bind(null, mtdKey(startYear, shown.n), !sent[mtdKey(startYear, shown.n)])}>
                <Submit className="btn-quiet">{sent[mtdKey(startYear, shown.n)] ? "Mark not sent" : "Mark sent"}</Submit>
              </form>
            )}
          </div>
        </div>
        {!canExport && <p className="mt-2 text-xs text-muted">Downloads are on Solo and Pro. You can copy each figure below on any plan.</p>}

        <table className="tbl mt-3">
          <tbody>
            {MTD_FIELDS.map((f) => (
              <tr key={f.field}>
                <td>
                  {f.label}
                  {f.kind === "income" && <span className="ml-1.5 text-xs text-muted">income</span>}
                </td>
                <td className="text-right font-medium tabular-nums">{money(ytd.fields[f.field])}</td>
                <td className="w-20 text-right">
                  <CopyButton text={ytd.fields[f.field].toFixed(2)} />
                </td>
              </tr>
            ))}
            <tr className="border-t-2 border-line">
              <td>
                Total expenses
                <span className="block text-xs text-muted">
                  {ytd.canConsolidate
                    ? "Your turnover is under the VAT threshold, so you can send this one figure instead of each category."
                    : "Turnover is over the VAT threshold, so send each category."}
                </span>
              </td>
              <td className="text-right font-medium tabular-nums">{money(ytd.expenses)}</td>
              <td className="text-right">
                <CopyButton text={ytd.expenses.toFixed(2)} />
              </td>
            </tr>
            <tr>
              <td className="font-semibold">Profit so far</td>
              <td className="text-right font-semibold tabular-nums">{money(ytd.profit)}</td>
              <td />
            </tr>
          </tbody>
        </table>
        <p className="mt-3 text-xs text-muted">
          How to send it: open your MTD software (or bridging software, using the download), pick Q{shown.n}, and enter these year-to-date figures. Then
          click Mark sent here. HMRC lists recognised software at{" "}
          <a href="https://www.gov.uk/guidance/find-software-thats-compatible-with-making-tax-digital-for-income-tax" className="link" target="_blank" rel="noreferrer">
            gov.uk
          </a>
          .
        </p>
      </div>
    </div>
  );
}

import Link from "next/link";
import { date, money, money0, pct, relDays } from "@/lib/format";
import { requireUser } from "@/lib/supabase/server";
import { currentTaxYear, estimateTax, isoDaysFromToday, RATES, SA103S_BOXES, STUDENT_LOAN_PLANS, taxYear, todayIso, yearFigures, yearProgress } from "@/lib/tax";
import type { Business, Transaction } from "@/lib/types";

export const metadata = { title: "Tax" };

export default async function TaxPage({ searchParams }: PageProps<"/app/tax">) {
  const { supabase, userId } = await requireUser();
  const sp = await searchParams;
  const current = currentTaxYear();
  const startYear = Number(sp.year) >= 2000 && Number(sp.year) <= current ? Number(sp.year) : current;
  const year = taxYear(startYear);
  const yearAgo = isoDaysFromToday(-365);
  const [{ data: business }, { data: txns }, { data: last12 }] = await Promise.all([
    supabase.from("businesses").select("*").eq("owner_id", userId).maybeSingle<Business>(),
    supabase.from("transactions").select("kind, date, amount, category").gte("date", year.from).lte("date", year.to).returns<Transaction[]>(),
    supabase.from("transactions").select("amount").eq("kind", "income").gte("date", yearAgo),
  ]);
  const plan = business?.student_loan_plan ?? null;
  const f = yearFigures(startYear, txns ?? []);
  const est = estimateTax(f.bestProfit, plan);
  const progress = yearProgress(startYear);
  const running = progress < 1;
  const projectedProfit = running && progress > 0.08 ? f.bestProfit / progress : null;
  const projected = projectedProfit != null ? estimateTax(projectedProfit, plan) : null;
  const rolling = (last12 ?? []).reduce((s, t) => s + Number(t.amount), 0);
  const qualifyingIncome = projectedProfit != null ? f.income / progress : f.income;
  const today = todayIso();

  const boxes = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="h1 mr-auto">Self Assessment helper</h1>
        <Link href={`/app/tax?year=${startYear - 1}`} className="btn-quiet px-2.5 py-1" aria-label="Previous tax year">
          ←
        </Link>
        <span className="text-sm font-semibold">{year.label}</span>
        {startYear < current && (
          <Link href={`/app/tax?year=${startYear + 1}`} className="btn-quiet px-2.5 py-1" aria-label="Next tax year">
            →
          </Link>
        )}
      </div>
      <p className="max-w-3xl text-sm text-muted">
        Your figures for the self-employment pages of your tax return (SA103S, the short version), and an estimate of what you&apos;ll owe. It&apos;s a guide
        to help you plan and fill in your return, not tax advice. If your situation is complicated, an accountant is worth it.
      </p>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="card overflow-x-auto lg:col-span-3">
          <h2 className="h2 mb-1">Your SA103S figures</h2>
          <p className="mb-3 text-sm text-muted">
            {running ? `So far (${pct(progress)} through the year).` : "For the whole year."} Copy these into the boxes on your online return.
          </p>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-line">
              {boxes.map((b) => (
                <tr key={b} className={b === 20 || b === 9 ? "font-semibold" : ""}>
                  <td className="w-14 py-2 text-muted">Box {b}</td>
                  <td className="py-2">{SA103S_BOXES[b]}</td>
                  <td className="py-2 text-right whitespace-nowrap">{f.boxes[b] ? money(f.boxes[b]) : <span className="text-muted">—</span>}</td>
                </tr>
              ))}
              <tr className="font-bold">
                <td className="py-2 text-muted" />
                <td className="py-2">Net profit</td>
                <td className="py-2 text-right">{money(f.profit)}</td>
              </tr>
            </tbody>
          </table>
          {f.tradingAllowanceBetter && (
            <p className="mt-4 rounded-xl bg-good-soft p-3 text-sm text-good">
              Your expenses are under £1,000, so claiming the <strong>£1,000 trading allowance</strong> instead of real expenses lowers your profit to{" "}
              {money(f.bestProfit)}. On the return, leave boxes 11–20 empty and put £1,000 (or your income, if less) in the trading allowance box. The
              estimate here already uses it.
            </p>
          )}
        </section>

        <div className="space-y-6 lg:col-span-2">
          <section className="card space-y-2 border-brand/30 bg-brand-soft">
            <h2 className="h2">Tax and NI {running ? "on profit so far" : `for ${year.label}`}</h2>
            <Line label="Profit" value={money(est.profit)} />
            <Line label="Tax-free personal allowance" value={money(est.personalAllowance)} />
            <Line label="Income tax" value={money(est.incomeTax)} />
            <Line label="Class 4 National Insurance" value={money(est.class4)} />
            {plan && <Line label={`Student loan (${STUDENT_LOAN_PLANS[plan].label})`} value={money(est.studentLoan)} />}
            <div className="border-t border-brand/20 pt-2">
              <Line label="Total" value={money(est.total)} bold />
              {est.profit > 0 && <p className="text-xs text-muted">About {pct(est.effectiveRate)} of your profit. Put that much aside from each payment you get.</p>}
            </div>
            {projected && (
              <p className="rounded-xl bg-white/70 p-3 text-sm">
                At this pace: about <strong>{money0(projectedProfit)}</strong> profit and <strong>{money0(projected.total)}</strong> tax and NI for the full
                year.
              </p>
            )}
          </section>

          <section className="card space-y-3 text-sm">
            <h2 className="h2">When to pay</h2>
            <Deadline when={year.filingDeadline} today={today}>
              File your {year.label} return online and pay what&apos;s left for {year.label}
              {est.paymentOnAccount > 0 && <>, plus the 1st payment on account for {taxYear(startYear + 1).label} (about {money0(est.paymentOnAccount)})</>}.
            </Deadline>
            {est.paymentOnAccount > 0 && (
              <Deadline when={`${startYear + 2}-07-31`} today={today}>
                2nd payment on account for {taxYear(startYear + 1).label}: about {money0(est.paymentOnAccount)}.
              </Deadline>
            )}
            <p className="text-xs text-muted">
              {est.paymentOnAccount > 0
                ? `Because your bill is over £${RATES.paymentOnAccountMin.toLocaleString("en-GB")}, HMRC asks for next year's tax in advance: two payments, each half of this year's income tax and NI. The first one makes the January after your first big year a heavy one, so plan for it.`
                : `Bills under £${RATES.paymentOnAccountMin.toLocaleString("en-GB")} don't need payments on account: you pay once, by 31 January.`}
            </p>
          </section>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card space-y-2 text-sm">
          <h2 className="h2">Making Tax Digital</h2>
          <p className="text-muted">
            From April 2026, sole traders with income over £50,000 keep digital records and send HMRC quarterly updates with compatible software. The
            limit drops to £30,000 from April 2027 and £20,000 from April 2028.
          </p>
          <p>
            Your income {running ? "this year is heading for" : "was"} <strong>{money0(qualifyingIncome)}</strong>
            {qualifyingIncome > 50_000
              ? ": over £50,000, so this applies to you now."
              : qualifyingIncome > 30_000
                ? ": over £30,000, so it applies to you from April 2027."
                : qualifyingIncome > 20_000
                  ? ": over £20,000, so it applies to you from April 2028."
                  : ": under £20,000, so it doesn't apply yet."}
          </p>
          <a href="https://www.gov.uk/guidance/check-if-youre-eligible-for-making-tax-digital-for-income-tax" className="link" target="_blank" rel="noreferrer">
            Check on GOV.UK
          </a>
        </section>

        <section className="card space-y-2 text-sm">
          <h2 className="h2">VAT watch</h2>
          <p className="text-muted">You must register for VAT if your turnover in any 12 months goes over £{RATES.vatThreshold.toLocaleString("en-GB")}.</p>
          <p>
            Last 12 months: <strong>{money0(rolling)}</strong>
          </p>
          <div className="h-2 overflow-hidden rounded-full bg-line">
            <div className={`h-full rounded-full ${rolling > RATES.vatThreshold * 0.85 ? "bg-bad" : "bg-brand"}`} style={{ width: `${Math.min(100, (rolling / RATES.vatThreshold) * 100)}%` }} />
          </div>
          <p className="text-xs text-muted">{pct(rolling / RATES.vatThreshold)} of the threshold.</p>
        </section>

        <section className="card space-y-2 text-sm">
          <h2 className="h2">Before you file</h2>
          <ul className="list-disc space-y-1 pl-5 text-muted">
            <li>Your UTR (10-digit tax reference) and Government Gateway login</li>
            <li>New to self-employment? Register by 5 October after your first tax year</li>
            <li>Other income: a job (P60), savings interest, rent, dividends</li>
            <li>Pension contributions and Gift Aid donations (they can lower your bill)</li>
            <li>Keep records for at least 5 years after the 31 January deadline</li>
          </ul>
          {business?.scottish_taxpayer && (
            <p className="rounded-xl bg-warn-soft p-2.5 text-xs text-warn">
              You&apos;re a Scottish taxpayer: Scotland has its own income tax bands, so this estimate (UK bands) will be a little out. NI is the same.
            </p>
          )}
          {!plan && (
            <p className="text-xs text-muted">
              Paying back a student loan?{" "}
              <Link href="/app/settings" className="link">
                Add your plan
              </Link>{" "}
              to include it.
            </p>
          )}
        </section>
      </div>
      <p className="text-xs text-muted">
        Rates used: {RATES.label} (England, Wales and Northern Ireland). Cash basis: income counts when it&apos;s paid to you, expenses when you pay them.
      </p>
    </div>
  );
}

function Line({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <p className={`flex justify-between text-sm ${bold ? "text-base font-bold" : ""}`}>
      <span className={bold ? "" : "text-muted"}>{label}</span>
      <span>{value}</span>
    </p>
  );
}

function Deadline({ when, today, children }: { when: string; today: string; children: React.ReactNode }) {
  const past = when < today;
  return (
    <div className={past ? "opacity-50" : ""}>
      <p className="font-semibold">
        {date(when)} <span className="font-normal text-muted">({past ? "passed" : relDays(when)})</span>
      </p>
      <p className="text-muted">{children}</p>
    </div>
  );
}

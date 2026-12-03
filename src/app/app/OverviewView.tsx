import Link from "next/link";
import { ReceiptButton } from "@/components/Uploads";
import { MONEY_TABS, OVERVIEW_PATH } from "@/lib/sections";
import { resolveRange } from "@/lib/range";
import { RangePicker } from "@/components/RangePicker";
import { Diary } from "./Diary";
import { TimeSummary } from "./TimeSummary";
import { InvoiceBadge, QuoteBadge } from "@/components/badges";
import { AddTransaction, ImportCsv } from "@/components/MoneyForms";
import { MonthBars } from "@/components/MonthBars";
import { QuickInvoice } from "@/components/QuickInvoice";
import { Section, SectionPage } from "@/components/Section";
import { SortTable } from "@/components/SortTable";
import { Reveal } from "@/components/Reveal";
import { ActionButton, AutoSelect, Submit } from "@/components/ui";
import { date, money, money0, pct, relDays } from "@/lib/format";
import { requireUser } from "@/lib/supabase/server";
import {
  categoryBox,
  companyYear,
  corporationTax,
  currentTaxYear,
  taxYearOfDate,
  estimateTax,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  isoDaysFromToday,
  RATES,
  SA103S_BOXES,
  STUDENT_LOAN_PLANS,
  taxYear,
  todayIso,
  yearFigures,
  yearProgress,
} from "@/lib/tax";
import type { Business, Invoice, Quote, Transaction } from "@/lib/types";
import { forOptions, forValue } from "@/lib/forOptions";
import { mtdKey, mtdQuarters } from "@/lib/mtd";
import { can } from "@/lib/plans";
import { MtdQuarters } from "./Mtd";
import { createQuote, deleteTransaction, setTransactionCategory, setTransactionFor } from "./actions";


/** Everything that isn't about one client, on one page: the year's numbers, what's coming up, invoices, money in and out, and tax. */
export async function OverviewView({ sp, section }: { sp: Record<string, string | string[] | undefined>; section: string }) {
  const { supabase, userId } = await requireUser();
  const base = MONEY_TABS.find((t) => t.id === section)?.path ?? OVERVIEW_PATH[section] ?? "/app";
  const current = currentTaxYear();
  // the Money page's period (Home's old figures live here now); tax follows the tax year that period ends in
  const range = resolveRange(sp);
  const startYear = Math.min(current, taxYearOfDate(range.to));
  const view = sp.show === "income" || sp.show === "expense" ? sp.show : "all";
  const year = taxYear(startYear);
  const today = todayIso();

  const [{ data: business }, { data: txns }, { data: invoices }, { data: projects }, { data: clients }, { data: last12 }, { data: rangeTxns }, { data: quotes }] = await Promise.all([
    supabase.from("businesses").select("*").eq("owner_id", userId).maybeSingle<Business>(),
    supabase.from("transactions").select("*").gte("date", year.from).lte("date", year.to).order("date", { ascending: false }).order("created_at", { ascending: false }).returns<Transaction[]>(),
    supabase.from("invoices").select("*").or(`status.neq.paid,and(issue_date.gte.${range.from},issue_date.lte.${range.to})`).order("issue_date", { ascending: false }).order("number", { ascending: false }).returns<Invoice[]>(),
    supabase.from("projects").select("id, name, client_id, status").order("created_at", { ascending: false }),
    supabase.from("clients").select("id, name, status").order("name"),
    supabase.from("transactions").select("amount").eq("kind", "income").gte("date", isoDaysFromToday(-365)),
    supabase.from("transactions").select("*").gte("date", range.from).lte("date", range.to).order("date", { ascending: false }).order("created_at", { ascending: false }).returns<Transaction[]>(),
    section === "quotes" ? supabase.from("quotes").select("*").order("created_at", { ascending: false }).returns<Quote[]>() : Promise.resolve({ data: null as Quote[] | null }),
  ]);

  const plan = business?.student_loan_plan ?? null;
  const f = yearFigures(startYear, txns ?? []);
  const est = estimateTax(f.bestProfit, plan);
  const progress = yearProgress(startYear);
  const running = progress < 1;
  const projectedProfit = running && progress > 0.08 ? f.bestProfit / progress : null;
  const projected = projectedProfit != null ? estimateTax(projectedProfit, plan) : null;
  const qualifyingIncome = projectedProfit != null ? f.income / progress : f.income;
  const rolling = (last12 ?? []).reduce((s, t) => s + Number(t.amount), 0);

  const clientName = (id: string | null) => clients?.find((c) => c.id === id)?.name ?? "";
  const project = (id: string) => projects?.find((p) => p.id === id);
  const unpaid = (invoices ?? []).filter((i) => i.status === "sent");
  const overdue = unpaid.filter((i) => i.due_date < today);
  const owed = unpaid.reduce((s, i) => s + Number(i.total), 0);
  const shown = (rangeTxns ?? []).filter((t) => view === "all" || t.kind === view);
  const rIn = (rangeTxns ?? []).filter((t) => t.kind === "income").reduce((s, t) => s + Number(t.amount), 0);
  const rOut = (rangeTxns ?? []).filter((t) => t.kind === "expense").reduce((s, t) => s + Number(t.amount), 0);
  // limited companies: Corporation Tax on the company's own financial year
  const isCompany = business?.business_type === "limited";
  const cy = companyYear(business?.year_end_month ?? 3, range.from <= today && today <= range.to ? today : range.to);
  const { data: cyTxns } = isCompany
    ? await supabase.from("transactions").select("kind, amount").gte("date", cy.from).lte("date", cy.to)
    : { data: [] as { kind: string; amount: number }[] };
  const cyIn = (cyTxns ?? []).filter((t) => t.kind === "income").reduce((s, t) => s + Number(t.amount), 0);
  const cyOut = (cyTxns ?? []).filter((t) => t.kind === "expense").reduce((s, t) => s + Number(t.amount), 0);
  const ct = corporationTax(cyIn - cyOut);
  const rate = isCompany ? ct.rate || corporationTax(rIn - rOut).rate : est.effectiveRate || estimateTax(rIn - rOut, plan).effectiveRate;
  const options = (kind: "income" | "expense") => (kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => ({ value: c.name, label: c.name }));
  const live = (clients ?? []).filter((c) => c.status !== "past");
  const forOpts = forOptions(live, (projects ?? []).filter((p) => p.status !== "done"));
  // every line's current client / project stays choosable, even when it's past or done
  const allOpts = forOptions(clients ?? [], projects ?? []);
  const href = (s = view) => {
    const q = new URLSearchParams(Object.entries(sp).filter(([k, v]) => k !== "show" && typeof v === "string") as [string, string][]);
    if (s !== "all") q.set("show", s);
    return `${base}${q.toString() ? `?${q}` : ""}`;
  };
  const isCompanyEarly = business?.business_type === "limited";
  const deadlines = [
    { date: year.poa1Due, label: `1st payment on account for ${year.label}, plus last year's balance` },
    { date: year.poa2Due, label: `2nd payment on account for ${year.label}` },
    {
      date: year.filingDeadline,
      label: `File the ${year.label} return and pay the rest${est.paymentOnAccount > 0 ? `, plus about ${money0(est.paymentOnAccount)} on account for ${taxYear(startYear + 1).label}` : ""}`,
    },
  ];
  // Making Tax Digital: quarterly updates (year-to-date figures), with their deadlines in the diary once you've said you're signed up
  const mtdQs = mtdQuarters(startYear, !!business?.mtd_calendar);
  const mtdSent = business?.prefs?.mtd_sent ?? {};
  const { data: mtdRange } = business?.mtd_calendar && !isCompanyEarly
    ? await supabase.from("transactions").select("kind, date, amount, category").gte("date", mtdQs[0].ytdFrom).lte("date", mtdQs[3].to).returns<Transaction[]>()
    : { data: null };
  const mtdTxns = mtdRange ?? txns ?? [];
  if (business?.mtd_on && !isCompanyEarly) {
    for (const q of mtdQs) deadlines.push({ date: q.due, label: `Making Tax Digital: send your Q${q.n} update (to ${date(q.to)})${mtdSent[mtdKey(startYear, q.n)] ? ", sent" : ""}` });
    deadlines.sort((x, y) => x.date.localeCompare(y.date));
  }
  const mtdApplies =
    qualifyingIncome > 50_000
      ? "Income over £50,000: send HMRC these year-to-date figures each quarter."
      : qualifyingIncome > 30_000
        ? "Income over £30,000: quarterly updates start April 2027."
        : qualifyingIncome > 20_000
          ? "Income over £20,000: quarterly updates start April 2028."
          : "Income under £20,000: not needed yet.";
  const mtdNext = mtdQs.find((q) => !mtdSent[mtdKey(startYear, q.n)] && q.due >= today);
  const mtdMeta = mtdNext ? `Q${mtdNext.n} due ${date(mtdNext.due)}` : "All sent";
  const nextDeadline = deadlines.find((d) => d.date >= today);
  const unpaidMeta = unpaid.length ? `${unpaid.length} unpaid (${money0(owed)})` : (invoices ?? []).some((i) => i.status === "paid") ? "All paid" : "Nothing sent yet";
  const invoiceMeta = [unpaidMeta, overdue.length ? `${overdue.length} overdue` : "", `${(invoices ?? []).filter((i) => i.status === "draft").length || "no"} drafts`]
    .filter(Boolean)
    .join(" · ");

  const blocks: Record<string, React.ReactNode> = {
    diary: <Diary month={typeof sp.cal === "string" ? sp.cal : undefined} taxDates={deadlines} />,
    time: <TimeSummary sp={sp} />,
    year: (
        <Section
          id="year"
          title="Month by month"
          meta={projected && f.income > 0 ? `heading for ${money0(projectedProfit)} profit this year` : `${money0(f.profit)} profit so far`}
        >
          <MonthBars months={f.byMonth} />
          {projected && f.income > 0 && (
            <p className="text-sm text-muted">
              At this pace the year ends around <strong className="font-semibold text-ink">{money0(projectedProfit)}</strong> profit and{" "}
              <strong className="font-semibold text-ink">{money0(projected.total)}</strong> tax and NI.
            </p>
          )}
        </Section>
    ),
    invoices: (
        <Section
          id="invoices"
          title="Invoices"
          meta={invoiceMeta}
          actions={
            <QuickInvoice
              clients={(clients ?? []).filter((c) => c.status !== "past")}
              projects={(projects ?? []).filter((p) => ["enquiry", "quoted", "active", "on_hold"].includes(p.status))}
            />
          }
        >
          {invoices?.length ? (
            <SortTable
              columns={[{ label: "Number" }, { label: "Client" }, { label: "Issued" }, { label: "Due / paid" }, { label: "Amount", right: true }, { label: "Status", right: true }]}
              initial={2}
              rows={invoices.map((i) => ({
                key: i.id,
                sort: [i.number, clientName(i.client_id), i.issue_date, (i.status === "paid" ? i.paid_date : i.due_date) ?? "", Number(i.total), statusRank(i, today)],
                cells: [
                  <Link key="n" href={`/app/invoices/${i.id}`} className="font-medium hover:text-brand">
                    {i.number}
                  </Link>,
                  i.client_id ? (
                    <Link key="c" href={`/app/clients/${i.client_id}`} className="hover:text-brand">
                      {clientName(i.client_id)}
                    </Link>
                  ) : (
                    <span key="c" className="text-muted">—</span>
                  ),
                  <span key="i" className="text-muted">{date(i.issue_date)}</span>,
                  <span key="d" className="text-muted">{i.status === "paid" ? date(i.paid_date) : date(i.due_date)}</span>,
                  money(i.total),
                  <InvoiceBadge key="s" status={i.status} dueDate={i.due_date} />,
                ],
              }))}
            />
          ) : (
            <p className="text-sm text-muted">No invoices yet. Make one here or from a client.</p>
          )}
        </Section>
    ),
    quotes: (
        <Section
          id="quotes"
          title="Quotes"
          meta={quotes?.length ? `${quotes.filter((q) => q.status === "sent").length || "none"} awaiting reply · ${quotes.filter((q) => q.status === "draft").length || "no"} drafts` : undefined}
          actions={
            (clients ?? []).some((c) => c.status !== "past") && (
              <form action={createQuote} className="flex flex-wrap items-center gap-1.5">
                <select name="client_id" className="input w-48" aria-label="Client" required defaultValue="">
                  <option value="" disabled>
                    Client…
                  </option>
                  {(clients ?? [])
                    .filter((c) => c.status !== "past")
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
                <Submit className="btn whitespace-nowrap" pendingText="Creating…">
                  + Quote
                </Submit>
              </form>
            )
          }
        >
          {quotes?.length ? (
            <SortTable
              columns={[{ label: "Number" }, { label: "Client" }, { label: "For" }, { label: "Created" }, { label: "Valid until" }, { label: "Amount", right: true }, { label: "Status", right: true }]}
              initial={3}
              rows={quotes.map((q) => ({
                key: q.id,
                sort: [q.number, clientName(q.client_id), q.title, q.created_at, q.valid_until ?? "", Number(q.total), ["sent", "draft", "accepted", "declined"].indexOf(q.status)],
                cells: [
                  <Link key="n" href={`/app/quotes/${q.id}`} className="font-medium hover:text-brand">
                    {q.number}
                  </Link>,
                  <Link key="c" href={`/app/clients/${q.client_id}/money`} className="hover:text-brand">
                    {clientName(q.client_id)}
                  </Link>,
                  <Link key="t" href={`/app/quotes/${q.id}`} className="hover:text-brand">
                    {q.title}
                  </Link>,
                  <span key="d" className="text-muted">{date(q.created_at)}</span>,
                  <span key="v" className={q.status === "sent" && q.valid_until && q.valid_until < today ? "text-bad" : "text-muted"}>{date(q.valid_until)}</span>,
                  money(q.total),
                  <span key="s" className="whitespace-nowrap">
                    {q.status === "sent" && !q.on_client_page && <span className="mr-1.5 text-xs text-muted">not on page</span>}
                    <QuoteBadge status={q.status} />
                  </span>,
                ],
              }))}
            />
          ) : (
            <p className="text-sm text-muted">No quotes yet. Make one here or from a client.</p>
          )}
        </Section>
    ),
    money: (
        <Section
          id="money"
          title="Money in & out"
          meta={`${(rangeTxns ?? []).length} lines · ${range.label}`}
          actions={
            <nav className="seg" aria-label="Show">
              {(["all", "income", "expense"] as const).map((s) => (
                <Link key={s} href={href(s)} aria-current={view === s ? "page" : undefined}>
                  {{ all: "All", income: "In", expense: "Out" }[s]}
                </Link>
              ))}
            </nav>
          }
        >
          <Reveal label="+ Add money in or out" primary>
          <AddTransaction options={forOpts} />
        </Reveal>
          {shown.length ? (
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>What for</th>
                    <th>Category</th>
                    <th className="hidden md:table-cell">Client / project</th>
                    <th className="hidden sm:table-cell">Box</th>
                    <th className="text-right">Amount</th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody>
                  {shown.map((t) => (
                    <tr key={t.id} className="group">
                      <td className="whitespace-nowrap text-muted">{date(t.date)}</td>
                      <td className="max-w-64 truncate" title={t.description}>
                        {t.description || <span className="text-muted">—</span>}{" "}
                        {!t.invoice_id && <ReceiptButton transactionId={t.id} userId={userId} path={t.receipt_path} />}
                      </td>
                      <td className="py-1.5">
                        {t.invoice_id ? (
                          <Link href={`/app/invoices/${t.invoice_id}`} className="text-muted hover:text-brand">
                            {t.category} (invoice)
                          </Link>
                        ) : (
                          <AutoSelect label="Category" value={t.category} options={options(t.kind)} onSave={setTransactionCategory.bind(null, t.id)} className="input w-48 py-1 text-xs" />
                        )}
                      </td>
                      <td className="hidden py-1.5 md:table-cell">
                        {t.invoice_id ? (
                          <span className="text-muted">{[clientName(t.client_id), t.project_id && project(t.project_id)?.name].filter(Boolean).join(" · ")}</span>
                        ) : (
                          <AutoSelect label="Client or project" value={forValue(t)} options={allOpts} onSave={setTransactionFor.bind(null, t.id)} className="input w-44 py-1 text-xs" />
                        )}
                      </td>
                      <td className="hidden text-xs text-muted sm:table-cell">{categoryBox(t.kind, t.category)}</td>
                      <td className={`text-right font-medium whitespace-nowrap ${t.kind === "income" ? "text-good" : ""}`}>
                        {t.kind === "income" ? "+" : "−"}
                        {money(t.amount)}
                      </td>
                      <td className="py-1">
                        {!t.invoice_id && (
                          <span className="opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                            <ActionButton action={deleteTransaction.bind(null, t.id)} confirmText="Delete this line?">
                              ✕
                            </ActionButton>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={5}>{shown.length} lines</td>
                    <td className="text-right whitespace-nowrap">{money(shown.reduce((s, t) => s + (t.kind === "income" ? 1 : -1) * Number(t.amount), 0))}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted">Nothing in {year.label} yet.</p>
          )}
          <details className="text-sm">
            <summary className="cursor-pointer text-muted hover:text-ink">Import a bank statement (CSV)</summary>
            <div className="mt-2 space-y-2">
              <p className="text-muted">Money in lands as Client work and money out as Other, so you can sort them above. Lines already here are skipped.</p>
              <ImportCsv />
            </div>
          </details>
        </Section>
    ),
    tax: isCompany ? (
      <Section id="tax" title={`Corporation Tax · ${cy.label}`} meta={`${money0(ct.tax)} estimated · pay by ${date(cy.payBy)}`}>
        <p className="text-sm text-muted">
          An estimate for your limited company&apos;s {cy.label} ({date(cy.from)} to {date(cy.to)}), from the money in and out recorded here. A guide to plan
          with, not tax advice; your accountant will adjust for things like capital allowances and director&apos;s pay.
        </p>
        <div className="grid gap-8 lg:grid-cols-5">
          <div className="space-y-6 text-sm lg:col-span-3">
            <div className="overflow-hidden rounded-md border border-line">
              <Row label="Money in" value={money(cyIn)} />
              <Row label="Money out (allowable costs)" value={money(cyOut)} />
              <Row label="Taxable profit" value={money(ct.profit)} />
              <Row label="Rate" value={ct.band} />
              <div className="flex justify-between bg-brand-soft px-3 py-2.5 font-semibold">
                <span>Corporation Tax</span>
                <span className="text-base">{money(ct.tax)}</span>
              </div>
            </div>
            <p className="text-muted">
              Corporation Tax is 19% on profits up to £50,000 and 25% over £250,000, with marginal relief in between. Thresholds are shared if you have
              associated companies, and shortened for a year under 12 months.
            </p>
          </div>
          <div className="space-y-2.5 text-sm lg:col-span-2">
            {[
              { d: cy.accountsBy, l: "File your accounts at Companies House" },
              { d: cy.payBy, l: `Pay Corporation Tax (about ${money0(ct.tax)})` },
              { d: cy.returnBy, l: "File the Company Tax Return (CT600)" },
            ]
              .sort((a, b) => a.d.localeCompare(b.d))
              .map((x) => (
                <p key={x.l} className={x.d < today ? "opacity-45" : ""}>
                  <span className="font-semibold">{date(x.d)}</span> <span className="text-muted">({x.d < today ? "passed" : relDays(x.d)})</span>
                  <span className="block text-muted">{x.l}</span>
                </p>
              ))}
          </div>
        </div>
        <div className="grid gap-x-8 gap-y-4 border-t border-line pt-4 text-sm sm:grid-cols-3">
          <div>
            <p className="font-semibold">You, the director</p>
            <p className="text-muted">Salary and dividends you take are taxed on your own Self Assessment, separately from the company.</p>
          </div>
          <div>
            <p className="font-semibold">VAT</p>
            <p className="text-muted">
              Last 12 months {money0(rolling)}, {pct(rolling / RATES.vatThreshold)} of the £{RATES.vatThreshold.toLocaleString("en-GB")} threshold.
            </p>
          </div>
          <div>
            <p className="font-semibold">Your tax settings</p>
            <p className="text-muted">
              Limited company, year ending {cy.to.slice(5) === "03-31" ? "31 March" : `at the end of month ${business?.year_end_month}`}.{" "}
              <Link href="/app/settings?tab=invoicing#tax-settings" className="link">
                Change
              </Link>
              <span className="mx-1.5 text-edge">·</span>
              <Link href="/app/export" className="link">
                Export for your accountant
              </Link>
            </p>
          </div>
        </div>
      </Section>
    ) : (
      <>
        <Section id="tax" title={`Tax · Self Assessment ${year.label}`} meta={`${money0(est.total)} tax and NI${running ? " so far" : ""}${nextDeadline ? ` · next: ${date(nextDeadline.date)}` : ""}`}>
          <div>
            <p className="text-sm text-muted">
              {running ? `So far, ${pct(progress)} through the year.` : "The whole year."} Figures for the self-employment (short) pages, SA103S. A guide to plan
              with, not tax advice.
            </p>
          </div>
          <div className="grid gap-8 lg:grid-cols-5">
            <div className="overflow-x-auto lg:col-span-3">
              <table className="tbl">
                <tbody>
                  {[9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((b) => (
                    <tr key={b} className={b === 9 || b === 20 ? "font-semibold" : ""}>
                      <td className="w-16 font-normal whitespace-nowrap text-muted">Box {b}</td>
                      <td>{SA103S_BOXES[b]}</td>
                      <td className="text-right whitespace-nowrap">{f.boxes[b] ? money(f.boxes[b]) : <span className="text-muted">—</span>}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td />
                    <td>Net profit</td>
                    <td className="text-right">{money(f.profit)}</td>
                  </tr>
                </tfoot>
              </table>
              {f.tradingAllowanceBetter && (
                <p className="mt-3 rounded-md bg-good-soft px-3 py-2 text-sm text-good">
                  Expenses are under £1,000, so the £1,000 trading allowance beats them: profit {money(f.bestProfit)}. Leave boxes 11–20 empty and claim the
                  allowance. The estimate uses it.
                </p>
              )}
            </div>

            <div className="space-y-6 text-sm lg:col-span-2">
              <div className="overflow-hidden rounded-md border border-line">
                <Row label="Profit" value={money(est.profit)} />
                <Row label="Tax-free allowance" value={money(est.personalAllowance)} />
                <Row label="Income tax" value={money(est.incomeTax)} />
                <Row label="Class 4 NI" value={money(est.class4)} />
                {plan && <Row label={`Student loan (${STUDENT_LOAN_PLANS[plan].label})`} value={money(est.studentLoan)} />}
                <div className="flex justify-between bg-brand-soft px-3 py-2.5 font-semibold">
                  <span>Tax and NI{running ? " so far" : ""}</span>
                  <span className="text-base">{money(est.total)}</span>
                </div>
              </div>
              <ul className="space-y-2.5">
                {deadlines.map((d) => (
                  <li key={d.date} className={d.date < today ? "opacity-45" : ""}>
                    <span className="font-semibold">{date(d.date)}</span> <span className="text-muted">({d.date < today ? "passed" : relDays(d.date)})</span>
                    <span className="block text-muted">{d.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid gap-x-8 gap-y-4 border-t border-line pt-4 text-sm sm:grid-cols-2">
            <div>
              <p className="font-semibold">VAT</p>
              <p className="text-muted">
                Last 12 months {money0(rolling)}, {pct(rolling / RATES.vatThreshold)} of the £{RATES.vatThreshold.toLocaleString("en-GB")} threshold.
              </p>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
                <div className={`h-full ${rolling > RATES.vatThreshold * 0.85 ? "bg-bad" : "bg-brand"}`} style={{ width: `${Math.min(100, (rolling / RATES.vatThreshold) * 100)}%` }} />
              </div>
            </div>
            <div>
              <p className="font-semibold">Your tax settings</p>
              <p className="text-muted">
                {plan ? `Student loan: ${STUDENT_LOAN_PLANS[plan].label}.` : "No student loan."}
                {business?.scottish_taxpayer ? " Scottish taxpayer: Scottish bands differ, so income tax here is approximate." : ""}{" "}
                <Link href="/app/settings?tab=invoicing#tax-settings" className="link">
                  Change
                </Link>
                <span className="mx-1.5 text-edge">·</span>
                <Link href="/app/export" className="link">
                  Export for your accountant
                </Link>
              </p>
            </div>
          </div>
          <p className="text-xs text-muted">Rates: {RATES.label}, England, Wales and NI. Cash basis: income counts when paid to you, expenses when you pay.</p>
        </Section>
        <div className="mt-10 border-t-2 border-line pt-8">
          <MtdQuarters
            startYear={startYear}
            txns={mtdTxns}
            calendar={!!business?.mtd_calendar}
            signedUp={!!business?.mtd_on}
            sent={mtdSent}
            today={today}
            focus={Number(sp.mtdq) || undefined}
            hrefFor={(n) => {
              const q = new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === "string") as [string, string][]);
              q.set("mtdq", String(n));
              return `${base}?${q}#mtd`;
            }}
            canExport={can(business, "export")}
            applies={mtdApplies}
            next={mtdMeta}
          />
        </div>
      </>
    ),
  };


  if (MONEY_TABS.some((t) => t.id === section)) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="h1 mr-auto">Money</h1>
          <RangePicker value={range.key} from={range.from} to={range.to} base={base} />
        </div>
        <p className="-mt-3 text-sm text-muted">{range.label}</p>
        <div className="stats">
          <Stat label="Money in" value={money0(rIn)} />
          <Stat label="Money out" value={money0(rOut)} />
          <Stat label="Profit" value={money0(rIn - rOut)} />
          <Stat label="Put aside for tax" value={money0(Math.max(0, rIn - rOut) * rate)} note={rate ? `${pct(rate)} of profit` : undefined} accent />
          <Stat label="Unpaid now" value={money0(owed)} note={overdue.length ? `${overdue.length} overdue` : undefined} bad={overdue.length > 0} />
        </div>
        <nav className="tabs" aria-label="Money">
          {MONEY_TABS.map((t) => (
            <Link key={t.id} href={t.path} aria-current={t.id === section ? "page" : undefined}>
              {t.label}
            </Link>
          ))}
        </nav>
        <SectionPage hideTitle>{blocks[section]}</SectionPage>
      </div>
    );
  }
  return <SectionPage>{blocks[section]}</SectionPage>;
}

function Stat({ label, value, note, accent, bad }: { label: string; value: string; note?: string; accent?: boolean; bad?: boolean }) {
  return (
    <div className="stat">
      <p className="stat-label">{label}</p>
      <p className={`stat-value ${accent ? "text-brand" : ""}`}>{value}</p>
      {note && <p className={`text-xs ${bad ? "font-medium text-bad" : "text-muted"}`}>{note}</p>}
    </div>
  );
}

const statusRank = (i: { status: string; due_date: string }, today: string) => (i.status === "sent" && i.due_date < today ? 0 : i.status === "sent" ? 1 : i.status === "draft" ? 2 : 3);

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-line px-3 py-2">
      <span className="text-muted">{label}</span>
      <span>{value}</span>
    </div>
  );
}

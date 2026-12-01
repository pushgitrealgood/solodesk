import Link from "next/link";
import type { ReactNode } from "react";
import { InvoiceBadge, ProjectBadge } from "@/components/badges";
import { BusinessMark } from "@/components/BusinessMark";
import { ReminderForm } from "@/components/DiaryCalendar";
import { AddTransaction } from "@/components/MoneyForms";
import { MonthBars } from "@/components/MonthBars";
import { RangePicker } from "@/components/RangePicker";
import { QuickInvoice } from "@/components/QuickInvoice";
import { Reveal } from "@/components/Reveal";
import { RunningNote } from "@/components/TimeRows";
import { Timer } from "@/components/Timer";
import { AutoCheck, Submit } from "@/components/ui";
import { forOptions } from "@/lib/forOptions";
import { date, hm, money, money0, pct, relDays } from "@/lib/format";
import { monthsBetween, resolveRange } from "@/lib/range";
import { requireUser } from "@/lib/supabase/server";
import { currentTaxYear, estimateTax, isoDaysFromToday, taxYear, todayIso, yearFigures } from "@/lib/tax";
import type { Business, Invoice, Project, Proof, ProofComment, Task, TimeEntry, Transaction } from "@/lib/types";
import { startTimerFrom, toggleTask } from "./actions";

/** Home: the period's numbers, then widgets for what needs you now, then every project on a timeline. */
export async function Home({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const { supabase, userId } = await requireUser();
  const today = todayIso();
  const range = resolveRange(sp, today);
  const ty = taxYear(currentTaxYear());
  const monday = isoDaysFromToday(-((new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7));

  const [
    { data: business },
    { data: txns },
    { data: yearTxns },
    { data: unpaid },
    { data: projects },
    { data: clients },
    { data: tasks },
    { data: proofs },
    { data: changes },
    { data: time },
  ] = await Promise.all([
    supabase.from("businesses").select("*").eq("owner_id", userId).maybeSingle<Business>(),
    supabase.from("transactions").select("kind, date, amount, category").gte("date", range.from).lte("date", range.to).returns<Transaction[]>(),
    supabase.from("transactions").select("kind, date, amount, category").gte("date", ty.from).lte("date", ty.to).returns<Transaction[]>(),
    supabase.from("invoices").select("id, number, total, due_date, status, client_id").eq("status", "sent").order("due_date").returns<Invoice[]>(),
    supabase.from("projects").select("*").in("status", ["enquiry", "quoted", "active", "on_hold"]).order("due", { nullsFirst: false }).returns<Project[]>(),
    supabase.from("clients").select("id, name, status").order("name"),
    supabase.from("tasks").select("*").eq("done", false).returns<Task[]>(),
    supabase.from("proofs").select("*").order("version", { ascending: false }).returns<Proof[]>(),
    supabase.from("proof_comments").select("proof_id").eq("is_change", true).is("resolved_at", null).returns<Pick<ProofComment, "proof_id">[]>(),
    supabase.from("time_entries").select("*").or(`date.gte.${monday},running_since.not.is.null`).returns<TimeEntry[]>(),
  ]);

  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/London" }).format(new Date()));
  const firstName = (business?.your_name || "").trim().split(/\s+/)[0];
  const greeting = `${hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"}${firstName ? `, ${firstName}` : ""}`;

  // ── the period's numbers
  const income = (txns ?? []).filter((t) => t.kind === "income").reduce((s, t) => s + Number(t.amount), 0);
  const out = (txns ?? []).filter((t) => t.kind === "expense").reduce((s, t) => s + Number(t.amount), 0);
  const profit = income - out;
  const plan = business?.student_loan_plan ?? null;
  const yearRate = estimateTax(yearFigures(ty.startYear, yearTxns ?? []).bestProfit, plan).effectiveRate;
  const rate = yearRate || estimateTax(profit, plan).effectiveRate;
  const owed = (unpaid ?? []).reduce((s, i) => s + Number(i.total), 0);
  const overdue = (unpaid ?? []).filter((i) => i.due_date < today);
  // a tax year ends on 5 April: chart it April to March
  const chartTo = range.key === "ty" || range.key === "lty" ? `${range.to.slice(0, 4)}-03-31` : range.to;
  const months = monthsBetween(range.from, chartTo).map((m) => ({
    ...m,
    income: (txns ?? []).filter((t) => t.kind === "income" && t.date.startsWith(m.key)).reduce((s, t) => s + Number(t.amount), 0),
    expenses: (txns ?? []).filter((t) => t.kind === "expense" && t.date.startsWith(m.key)).reduce((s, t) => s + Number(t.amount), 0),
  }));

  // ── lookups
  const clientName = (id: string | null) => clients?.find((c) => c.id === id)?.name ?? "";
  const project = (id: string | null) => projects?.find((p) => p.id === id);
  const live = (projects ?? []).filter((p) => p.status !== "on_hold");

  // ── needs doing: your to-dos and reminders due today or overdue
  const mine = (tasks ?? []).filter((t) => !t.for_client && t.due && t.due <= today).sort((a, b) => a.due!.localeCompare(b.due!));
  const soon = (tasks ?? []).filter((t) => !t.for_client && t.due && t.due > today && t.due <= isoDaysFromToday(7)).length;

  // ── approvals: latest version per project
  const latest = new Map<string, Proof>();
  for (const p of proofs ?? []) if (!latest.has(p.project_id) && project(p.project_id)) latest.set(p.project_id, p);
  const waiting = [...latest.values()].filter((p) => p.status === "waiting");
  const toFix = [...latest.values()].filter((p) => p.status === "changes");
  const openChanges = (proofId: string) => (changes ?? []).filter((c) => c.proof_id === proofId).length;

  // ── time
  const running = (time ?? []).find((e) => e.running_since);
  const weekMinutes = (time ?? []).filter((e) => e.date >= monday).reduce((s, e) => s + e.minutes, 0);

  return (
    <div className="space-y-6">
      {!business?.name && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-brand/30 bg-brand-soft px-4 py-3">
          <p>
            <strong className="font-semibold">Welcome.</strong> Add your business name and payment details so invoices are ready to send.
          </p>
          <Link href="/app/settings" className="btn">
            Set up
          </Link>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto flex items-center gap-3">
          <BusinessMark url={business?.logo_url} name={business?.name || business?.your_name || "You"} size="md" />
          <div>
            <h1 className="h1">{greeting}</h1>
            <p className="text-sm text-muted">
              {business?.name ? `${business.name} · ` : ""}
              {range.label}
            </p>
          </div>
        </div>
        <RangePicker value={range.key} from={range.from} to={range.to} />
      </div>

      <div className="stats">
        <Stat label="Money in" value={money0(income)} />
        <Stat label="Money out" value={money0(out)} />
        <Stat label="Profit" value={money0(profit)} />
        <Stat label="Put aside for tax" value={money0(Math.max(0, profit) * rate)} note={rate ? `${pct(rate)} of profit` : undefined} accent />
        <Stat label="Unpaid now" value={money0(owed)} note={overdue.length ? `${overdue.length} overdue` : undefined} bad={overdue.length > 0} />
      </div>

      <div className="flex flex-wrap items-start gap-2">
        <span className="py-1 text-sm text-muted">Quick add</span>
        <Reveal label="+ Reminder">
          <ReminderForm options={forOptions((clients ?? []).filter((c) => c.status !== "past"), live)} defaultDate={today} />
        </Reveal>
        <Reveal label="+ Money in or out">
          <AddTransaction options={forOptions((clients ?? []).filter((c) => c.status !== "past"), live)} />
        </Reveal>
        <Link href="/app/clients/new" className="btn-quiet py-1">
          + Client
        </Link>
        <Reveal label="+ Invoice">
          <QuickInvoice clients={(clients ?? []).filter((c) => c.status !== "past")} projects={live} />
        </Reveal>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {/* needs doing */}
        <Widget title="Needs doing" href="/app/diary" more={soon ? `${soon} more this week` : "Diary"}>
          {mine.length || overdue.length ? (
            <ul className="divide-y divide-line">
              {overdue.map((i) => (
                <li key={i.id} className="flex items-center gap-2 py-1.5">
                  <span className="mx-1 size-2 shrink-0 rounded-full bg-bad" />
                  <Link href={`/app/invoices/${i.id}`} className="min-w-0 flex-1 truncate hover:text-brand">
                    Chase {i.number} · {clientName(i.client_id)}
                  </Link>
                  <span className="shrink-0 text-xs text-bad">{relDays(i.due_date)}</span>
                </li>
              ))}
              {mine.map((t) => (
                <li key={t.id} className="flex items-center gap-2 py-1.5">
                  <AutoCheck checked={false} label={t.title} onSave={toggleTask.bind(null, t.id)} />
                  <Link href={t.project_id ? `/app/projects/${t.project_id}` : "/app/diary"} className="min-w-0 flex-1 hover:text-brand">
                    <span className="block truncate">{t.title}</span>
                    <span className="block truncate text-xs text-muted">{t.project_id ? `${clientName(project(t.project_id)?.client_id ?? null)} · ${project(t.project_id)?.name ?? ""}` : clientName(t.client_id) || "Reminder"}</span>
                  </Link>
                  <span className={`shrink-0 text-xs ${t.due! < today ? "text-bad" : "text-muted"}`}>{relDays(t.due!)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Nothing due today. {soon ? `${soon} coming up this week.` : ""}</Empty>
          )}
        </Widget>

        {/* approvals */}
        <Widget title="Approvals" more={`${waiting.length} out · ${toFix.length} to fix`}>
          {toFix.length || waiting.length ? (
            <ul className="divide-y divide-line">
              {toFix.map((p) => (
                <ApprovalRow key={p.id} proof={p} name={project(p.project_id)?.name ?? ""} client={clientName(project(p.project_id)?.client_id ?? null)}>
                  <span className="text-xs text-bad">{openChanges(p.id) ? `${openChanges(p.id)} change${openChanges(p.id) === 1 ? "" : "s"} to make` : "changes asked"}</span>
                </ApprovalRow>
              ))}
              {waiting.map((p) => (
                <ApprovalRow key={p.id} proof={p} name={project(p.project_id)?.name ?? ""} client={clientName(project(p.project_id)?.client_id ?? null)}>
                  <span className="text-xs text-warn">waiting {relDays(p.created_at.slice(0, 10)).replace(" ago", "")}</span>
                </ApprovalRow>
              ))}
            </ul>
          ) : (
            <Empty>Nothing out for approval.</Empty>
          )}
        </Widget>

        {/* timer */}
        <Widget title="Time" href="/app/time" more={`${hm(weekMinutes)} h this week`}>
          {running ? (
            <div className="space-y-2">
              <p className="text-sm">
                <Link href={`/app/projects/${running.project_id}?tab=time`} className="font-medium hover:text-brand">
                  {project(running.project_id)?.name ?? "Project"}
                </Link>{" "}
                <span className="text-muted">· {clientName(project(running.project_id)?.client_id ?? null)}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                <Timer projectId={running.project_id} runningSince={running.running_since} baseMinutes={running.minutes} />
                <RunningNote id={running.id} note={running.note} />
              </div>
            </div>
          ) : live.length ? (
            <form action={startTimerFrom} className="flex gap-1.5">
              <select name="project_id" required className="input min-w-0 flex-1" aria-label="Project">
                <option value="">Start a timer on…</option>
                {live.map((p) => (
                  <option key={p.id} value={p.id}>
                    {clientName(p.client_id) ? `${clientName(p.client_id)}: ` : ""}
                    {p.name}
                  </option>
                ))}
              </select>
              <Submit className="btn shrink-0" pendingText="…">
                ▶ Start
              </Submit>
            </form>
          ) : (
            <Empty>Start a project to track time.</Empty>
          )}
        </Widget>

        {/* active projects */}
        <Widget title="Active projects" href="/app/clients" more={`${live.length} open`} wide>
          {live.length ? (
            <ul className="divide-y divide-line">
              {live.slice(0, 6).map((p) => {
                const ts = (tasks ?? []).filter((t) => t.project_id === p.id);
                const next = ts.filter((t) => t.due).sort((a, b) => a.due!.localeCompare(b.due!))[0];
                const fromThem = ts.filter((t) => t.for_client).length;
                return (
                  <li key={p.id}>
                    <Link href={`/app/projects/${p.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 py-2 hover:text-brand">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{p.name}</span>
                        <span className="block truncate text-xs text-muted">
                          {clientName(p.client_id)}
                          {next && ` · next: ${next.title} ${relDays(next.due!)}`}
                          {fromThem > 0 && ` · ${fromThem} waiting on them`}
                        </span>
                      </span>
                      <ProjectBadge status={p.status} />
                      <span className={`w-24 text-right text-xs ${p.due && p.due < today ? "text-bad" : "text-muted"}`}>{p.due ? `due ${date(p.due)}` : "no deadline"}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>
              No projects on the go.{" "}
              <Link href="/app/clients" className="link">
                Pick a client to start one
              </Link>
            </Empty>
          )}
        </Widget>

        {/* unpaid */}
        <Widget title="Unpaid invoices" href="/app/invoices" more={money0(owed)}>
          {unpaid?.length ? (
            <ul className="divide-y divide-line">
              {unpaid.slice(0, 6).map((i) => (
                <li key={i.id}>
                  <Link href={`/app/invoices/${i.id}`} className="flex items-center gap-2 py-1.5 hover:text-brand">
                    <span className="min-w-0 flex-1 truncate">
                      {i.number} · {clientName(i.client_id)}
                    </span>
                    <span className="shrink-0 tabular-nums">{money(i.total)}</span>
                    <InvoiceBadge status={i.status} dueDate={i.due_date} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Everything&apos;s paid.</Empty>
          )}
        </Widget>

      </div>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">Money in and out</h2>
        <MonthBars months={months} />
      </section>
    </div>
  );
}

function Widget({ title, href, more, wide, children }: { title: string; href?: string; more?: string; wide?: boolean; children: ReactNode }) {
  return (
    <section className={`flex min-w-0 flex-col rounded-md border border-line p-4 ${wide ? "md:col-span-2" : ""}`}>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        {more &&
          (href ? (
            <Link href={href} className="text-xs text-muted hover:text-ink">
              {more} →
            </Link>
          ) : (
            <span className="text-xs text-muted">{more}</span>
          ))}
      </div>
      <div className="min-w-0 flex-1 text-sm">{children}</div>
    </section>
  );
}

const Empty = ({ children }: { children: ReactNode }) => <p className="py-2 text-sm text-muted">{children}</p>;

function ApprovalRow({ proof, name, client, children }: { proof: Proof; name: string; client: string; children: ReactNode }) {
  return (
    <li>
      <Link href={`/app/projects/${proof.project_id}?tab=proofs`} className="flex items-center gap-2 py-1.5 hover:text-brand">
        <span className="min-w-0 flex-1">
          <span className="block truncate">
            {name} <span className="text-muted">v{proof.version}</span>
          </span>
          <span className="block truncate text-xs text-muted">
            {client}
            {proof.title && ` · ${proof.title}`}
          </span>
        </span>
        {children}
      </Link>
    </li>
  );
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

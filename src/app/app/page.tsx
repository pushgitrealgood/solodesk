import Link from "next/link";
import { ProjectBadge } from "@/components/badges";
import { MonthBars } from "@/components/MonthBars";
import { date, money0, pct, relDays } from "@/lib/format";
import { requireUser } from "@/lib/supabase/server";
import { currentTaxYear, estimateTax, isoDaysFromToday, taxYear, todayIso, yearFigures, yearProgress } from "@/lib/tax";
import type { Business, Invoice, Project, Task, Transaction } from "@/lib/types";

export const metadata = { title: "Home" };

export default async function Dashboard() {
  const { supabase, userId } = await requireUser();
  const startYear = currentTaxYear();
  const year = taxYear(startYear);
  const today = todayIso();
  const soon = isoDaysFromToday(7);

  const [{ data: business }, { data: txns }, { data: unpaid }, { data: projects }, { data: tasks }, { data: clients }] = await Promise.all([
    supabase.from("businesses").select("*").eq("owner_id", userId).maybeSingle<Business>(),
    supabase.from("transactions").select("kind, date, amount, category").gte("date", year.from).lte("date", year.to).returns<Transaction[]>(),
    supabase.from("invoices").select("id, number, total, due_date, status, client_id").eq("status", "sent").order("due_date").returns<Invoice[]>(),
    supabase.from("projects").select("*").in("status", ["enquiry", "quoted", "active"]).order("due", { nullsFirst: false }).returns<Project[]>(),
    supabase.from("tasks").select("id, title, due, project_id, for_client").eq("done", false).eq("for_client", false).not("due", "is", null).lte("due", soon).order("due").limit(8).returns<Task[]>(),
    supabase.from("clients").select("id, name"),
  ]);

  const figures = yearFigures(startYear, txns ?? []);
  const soFar = estimateTax(figures.bestProfit, business?.student_loan_plan ?? null);
  const progress = yearProgress(startYear);
  const projectedProfit = progress > 0.08 ? figures.bestProfit / progress : figures.bestProfit;
  const projected = estimateTax(projectedProfit, business?.student_loan_plan ?? null);
  const owed = (unpaid ?? []).reduce((s, i) => s + Number(i.total), 0);
  const overdue = (unpaid ?? []).filter((i) => i.due_date < today);
  const clientName = (id: string | null) => clients?.find((c) => c.id === id)?.name ?? "";
  const projectName = (id: string) => projects?.find((p) => p.id === id)?.name;

  const nextDeadlines = [
    { date: year.poa1Due, label: `1st payment on account for ${year.label}, and last year's balance` },
    { date: year.poa2Due, label: `2nd payment on account for ${year.label}` },
    { date: year.filingDeadline, label: `File the ${year.label} return online and pay the balance` },
  ].filter((d) => d.date >= today);

  return (
    <div className="space-y-6">
      {!business?.name && (
        <div className="card flex flex-wrap items-center justify-between gap-3 border-brand/30 bg-brand-soft">
          <div>
            <p className="font-bold">Welcome to SoloDesk</p>
            <p className="text-sm text-muted">Add your business name and payment details so your invoices are ready to send.</p>
          </div>
          <Link href="/app/settings" className="btn">
            Set up your business
          </Link>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="h1">Tax year {year.label}</h1>
        <p className="text-sm text-muted">
          {date(year.from)} – {date(year.to)} · {pct(progress)} through
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Money in" value={money0(figures.income)} />
        <Stat label="Money out" value={money0(figures.expenses)} />
        <Stat label="Profit so far" value={money0(figures.profit)} />
        <Stat
          label="Put aside for tax"
          value={money0(soFar.total)}
          note={figures.bestProfit > 0 ? `About ${pct(soFar.effectiveRate)} of profit so far` : "Nothing yet"}
          tone="brand"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="h2">Month by month</h2>
            <Link href="/app/money" className="link text-sm">
              Add income or spending
            </Link>
          </div>
          <MonthBars months={figures.byMonth} />
          {figures.income > 0 && progress > 0.08 && progress < 1 && (
            <p className="mt-4 rounded-xl bg-paper p-3 text-sm text-muted">
              At this pace the year ends around <strong className="text-ink">{money0(projectedProfit)}</strong> profit and{" "}
              <strong className="text-ink">{money0(projected.total)}</strong> tax and NI.{" "}
              <Link href="/app/tax" className="link">
                See the breakdown
              </Link>
            </p>
          )}
        </section>

        <section className="card space-y-4">
          <div>
            <h2 className="h2">Waiting to be paid</h2>
            <p className="mt-1 text-2xl font-bold">{money0(owed)}</p>
            {overdue.length > 0 && <p className="text-sm font-semibold text-bad">{overdue.length} overdue</p>}
          </div>
          <ul className="divide-y divide-line text-sm">
            {(unpaid ?? []).slice(0, 5).map((i) => (
              <li key={i.id}>
                <Link href={`/app/invoices/${i.id}`} className="flex justify-between gap-2 py-2 hover:text-brand">
                  <span className="truncate">
                    {i.number} · {clientName(i.client_id)}
                  </span>
                  <span className={i.due_date < today ? "font-semibold text-bad" : "text-muted"}>{money0(i.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
          {!unpaid?.length && <p className="text-sm text-muted">No invoices out right now.</p>}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="h2">Projects on the go</h2>
            <Link href="/app/projects" className="link text-sm">
              All projects
            </Link>
          </div>
          {projects?.length ? (
            <ul className="divide-y divide-line">
              {projects.slice(0, 8).map((p) => (
                <li key={p.id}>
                  <Link href={`/app/projects/${p.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 hover:text-brand">
                    <span className="font-semibold">{p.name}</span>
                    <span className="text-sm text-muted">{clientName(p.client_id)}</span>
                    <span className="ml-auto flex items-center gap-2 text-sm">
                      {p.due && <span className={p.due < today ? "text-bad" : "text-muted"}>due {date(p.due)}</span>}
                      <ProjectBadge status={p.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">
              No projects yet.{" "}
              <Link href="/app/projects" className="link">
                Start one
              </Link>
            </p>
          )}
        </section>

        <div className="space-y-6">
          <section className="card">
            <h2 className="h2 mb-3">Due this week</h2>
            {tasks?.length ? (
              <ul className="space-y-2 text-sm">
                {tasks.map((t) => (
                  <li key={t.id}>
                    <Link href={`/app/projects/${t.project_id}`} className="block hover:text-brand">
                      <span className="font-medium">{t.title}</span>
                      <span className={`block text-xs ${t.due! < today ? "text-bad" : "text-muted"}`}>
                        {projectName(t.project_id)} · {relDays(t.due!)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Nothing due in the next 7 days.</p>
            )}
          </section>

          <section className="card">
            <h2 className="h2 mb-3">Tax dates</h2>
            <ul className="space-y-2 text-sm">
              {nextDeadlines.map((d) => (
                <li key={d.date}>
                  <span className="font-semibold">{date(d.date)}</span> <span className="text-muted">({relDays(d.date)})</span>
                  <span className="block text-muted">{d.label}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: "brand" }) {
  return (
    <div className={`card ${tone === "brand" ? "border-brand/30 bg-brand-soft" : ""}`}>
      <p className="label">{label}</p>
      <p className="text-2xl font-bold tracking-tight">{value}</p>
      {note && <p className="mt-0.5 text-xs text-muted">{note}</p>}
    </div>
  );
}

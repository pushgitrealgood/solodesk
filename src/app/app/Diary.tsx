import Link from "next/link";
import { DiaryCalendar, DOT, KIND_LABEL, ReminderForm, type DiaryKind } from "@/components/DiaryCalendar";
import { Reveal } from "@/components/Reveal";
import { forOptions } from "@/lib/forOptions";
import { Section } from "@/components/Section";
import { ActionButton, AutoCheck } from "@/components/ui";
import { date, money0, relDays } from "@/lib/format";
import { requireUser } from "@/lib/supabase/server";
import { isoDaysFromToday, todayIso } from "@/lib/tax";
import type { Task } from "@/lib/types";
import { deleteTask, toggleTask } from "./actions";

type Kind = DiaryKind;
type Item = { date: string | null; kind: Kind; title: string; sub?: string; href?: string; task?: Task };

/** Everything with a date: to-dos, reminders, invoices due, project deadlines, quote expiry and tax dates, as a month calendar and a list. */
export async function Diary({ month, taxDates }: { month?: string; taxDates: { date: string; label: string }[] }) {
  const { supabase } = await requireUser();
  const today = todayIso();
  const [{ data: tasks }, { data: projects }, { data: clients }, { data: invoices }, { data: quotes }] = await Promise.all([
    supabase.from("tasks").select("*").eq("done", false).eq("for_client", false).order("due", { nullsFirst: false }).returns<Task[]>(),
    supabase.from("projects").select("id, name, client_id, status, due").neq("status", "done"),
    supabase.from("clients").select("id, name, status").order("name"),
    supabase.from("invoices").select("id, number, client_id, due_date, total").eq("status", "sent"),
    supabase.from("quotes").select("id, number, title, client_id, valid_until").eq("status", "sent").not("valid_until", "is", null),
  ]);
  const clientName = (id: string | null) => clients?.find((c) => c.id === id)?.name ?? "";
  const forOpts = forOptions((clients ?? []).filter((c) => c.status !== "past"), (projects ?? []).filter((p) => p.status !== "done"));
  const project = (id: string | null) => projects?.find((p) => p.id === id);
  const clientHref = (id: string | null, hash = "") => (id ? `/app/clients/${id}${hash}` : undefined);

  const items: Item[] = [
    ...(tasks ?? []).map((t): Item => {
      const p = project(t.project_id);
      return t.project_id
        ? { date: t.due, kind: "todo", title: t.title, sub: [clientName(p?.client_id ?? null), p?.name].filter(Boolean).join(" · "), href: `/app/projects/${t.project_id}`, task: t }
        : { date: t.due, kind: "reminder", title: t.title, sub: clientName(t.client_id), href: clientHref(t.client_id), task: t };
    }),
    ...(projects ?? []).filter((p) => p.due).map((p): Item => ({ date: p.due, kind: "project", title: p.name, sub: clientName(p.client_id), href: `/app/projects/${p.id}` })),
    ...(invoices ?? []).map((i): Item => ({ date: i.due_date, kind: "invoice", title: `${i.number} · ${money0(i.total)}`, sub: clientName(i.client_id), href: `/app/invoices/${i.id}` })),
    ...(quotes ?? []).map((q): Item => ({ date: q.valid_until, kind: "quote", title: `${q.number} ${q.title}`, sub: clientName(q.client_id), href: `/app/quotes/${q.id}` })),
    ...taxDates.map((d): Item => ({ date: d.date, kind: "tax", title: d.label, href: "/app/tax" })),
  ];

  const soon = isoDaysFromToday(14);
  const overdue = items.filter((i) => i.date && i.date < today && i.kind !== "tax");
  const upcoming = items.filter((i) => i.date && i.date >= today && i.date <= soon).sort((a, b) => a.date!.localeCompare(b.date!));
  const undated = items.filter((i) => !i.date);
  const dueThisWeek = items.filter((i) => i.date && i.date >= today && i.date <= isoDaysFromToday(7)).length;

  // calendar month
  const [y, m] = (/^\d{4}-\d{2}$/.test(month ?? "") ? month! : today.slice(0, 7)).split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7; // Monday first
  const daysIn = new Date(Date.UTC(y, m, 0)).getUTCDate();
  // completed to-dos and reminders ticked this month (shown on the day they were done)
  const monthStart = `${y}-${String(m).padStart(2, "0")}-01`;
  const monthEnd = `${y}-${String(m).padStart(2, "0")}-${String(daysIn).padStart(2, "0")}T23:59:59Z`;
  const [{ data: done }, { data: paid }, { data: approvals }] = await Promise.all([
    supabase.from("tasks").select("*").eq("done", true).eq("for_client", false).gte("done_at", monthStart).lte("done_at", monthEnd).returns<Task[]>(),
    supabase.from("invoices").select("id, number, total, client_id, paid_date").eq("status", "paid").gte("paid_date", monthStart).lte("paid_date", monthEnd.slice(0, 10)),
    supabase.from("proofs").select("project_id, version, title, status, created_at, responded_at, responded_by").or(`created_at.gte.${monthStart},responded_at.gte.${monthStart}`).lte("created_at", monthEnd),
  ]);
  const approvalEntries = (approvals ?? []).flatMap((a) => {
    const p = project(a.project_id);
    const sub = [clientName(p?.client_id ?? null), p?.name].filter(Boolean).join(" · ");
    const href = `/app/projects/${a.project_id}?tab=proofs`;
    const out: { date: string; kind: DiaryKind; title: string; sub: string; href: string }[] = [];
    if (a.created_at >= monthStart) out.push({ date: a.created_at.slice(0, 10), kind: "approval", title: `v${a.version}${a.title ? ` ${a.title}` : ""} sent`, sub, href });
    if (a.responded_at && a.responded_at >= monthStart && a.status !== "waiting")
      out.push({ date: a.responded_at.slice(0, 10), kind: "approval", title: `v${a.version} ${a.status === "approved" ? "approved" : "changes asked"}${a.responded_by ? ` by ${a.responded_by}` : ""}`, sub, href });
    return out;
  });
  const cells = Array.from({ length: Math.ceil((lead + daysIn) / 7) * 7 }, (_, i) => {
    const d = i - lead + 1;
    return d >= 1 && d <= daysIn ? `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` : null;
  });
  const shift = (n: number) => {
    const d = new Date(Date.UTC(y, m - 1 + n, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  };
  const monthLabel = first.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <Section
      id="diary"
      title="Diary"
      meta={[overdue.length && `${overdue.length} overdue`, `${dueThisWeek} this week`].filter(Boolean).join(" · ")}
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* the month */}
        <div>
          <div className="mb-2 flex items-center gap-2">
            <p className="mr-auto font-semibold">{monthLabel}</p>
            <nav className="seg" aria-label="Month">
              <Link href={`/app/diary?cal=${shift(-1)}`} aria-label="Previous month">
                ←
              </Link>
              <Link href="/app/diary" aria-current={month ? undefined : "true"}>
                Today
              </Link>
              <Link href={`/app/diary?cal=${shift(1)}`} aria-label="Next month">
                →
              </Link>
            </nav>
          </div>
          <DiaryCalendar
            cells={cells}
            today={today}
            options={forOpts}
            entries={[
              ...items.map((it) => ({ date: it.date, kind: it.kind, title: it.title, sub: it.sub, href: it.href, taskId: it.task?.id })),
              ...(paid ?? []).map((i) => ({ date: i.paid_date!, kind: "paid" as DiaryKind, title: `${i.number} paid · ${money0(i.total)}`, sub: clientName(i.client_id), href: `/app/invoices/${i.id}` })),
              ...approvalEntries,
              ...(done ?? []).map((t) => ({
                date: (t.done_at ?? t.due ?? "").slice(0, 10),
                kind: (t.project_id ? "todo" : "reminder") as DiaryKind,
                title: t.title,
                sub: t.project_id ? [clientName(project(t.project_id)?.client_id ?? null), project(t.project_id)?.name].filter(Boolean).join(" · ") : clientName(t.client_id),
                href: t.project_id ? `/app/projects/${t.project_id}` : undefined,
                taskId: t.id,
                done: true,
              })),
            ]}
          />
          <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
            {(Object.keys(DOT) as Kind[]).map((k) => (
              <span key={k} className="flex items-center gap-1">
                <span className={`size-1.5 rounded-full ${DOT[k]}`} /> {KIND_LABEL[k]}
              </span>
            ))}
          </p>
        </div>

        {/* the list */}
        <div className="space-y-4 text-sm">
          <Reveal label="+ Add a reminder" primary>
            <ReminderForm options={forOpts} defaultDate={today} />
          </Reveal>
          <Group title="Overdue" items={overdue} today={today} tone="text-bad" />
          <Group title="Next two weeks" items={upcoming} today={today} empty="Nothing in the next two weeks." />
          <Group title="No date" items={undated} today={today} />
        </div>
      </div>
    </Section>
  );
}

function Group({ title, items, today, tone, empty }: { title: string; items: Item[]; today: string; tone?: string; empty?: string }) {
  if (!items.length) return empty ? <p className="text-muted">{empty}</p> : null;
  return (
    <div>
      <h3 className={`mb-1 text-xs font-semibold ${tone ?? "text-muted"}`}>{title}</h3>
      <ul className="divide-y divide-line border-y border-line">
        {items.map((it, i) => (
          <li key={i} className="group flex items-center gap-2 py-1.5">
            {it.task ? <AutoCheck checked={false} label={it.title} onSave={toggleTask.bind(null, it.task.id)} /> : <span className={`mx-1.5 size-2 shrink-0 rounded-full ${DOT[it.kind]}`} />}
            <span className="min-w-0 flex-1">
              {it.href ? (
                <Link href={it.href} className="block truncate hover:text-brand">
                  {it.title}
                </Link>
              ) : (
                <span className="block truncate">{it.title}</span>
              )}
              <span className="block truncate text-xs text-muted">{[KIND_LABEL[it.kind], it.sub].filter(Boolean).join(" · ")}</span>
            </span>
            {it.date && (
              <span className={`shrink-0 text-xs ${it.date < today ? "font-medium text-bad" : "text-muted"}`} title={date(it.date)}>
                {relDays(it.date)}
              </span>
            )}
            {it.kind === "reminder" && it.task && (
              <span className="opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                <ActionButton action={deleteTask.bind(null, it.task.id)} className="btn-danger px-1.5 py-0 text-xs">
                  ✕
                </ActionButton>
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

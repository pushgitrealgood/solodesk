import { can } from "@/lib/plans";
import { siteUrl } from "@/lib/site";
import { companyYear, currentTaxYear, taxYear } from "@/lib/tax";
import { mtdQuarters } from "@/lib/mtd";
import { createAdminClient } from "@/lib/supabase/server";

type Ev = { uid: string; date: string; title: string; description?: string; url?: string };

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const ymd = (iso: string) => iso.slice(0, 10).replace(/-/g, "");
const nextDay = (iso: string) => new Date(Date.parse(`${iso.slice(0, 10)}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
/** iCalendar lines are folded at 75 characters. */
const fold = (line: string) => (line.length <= 74 ? line : line.match(/.{1,74}/g)!.join("\r\n "));

/**
 * Your diary as a calendar feed (subscribe in Google / Apple / Outlook): to-dos, reminders, project deadlines, invoices
 * and quotes due, and tax dates, as all-day events. The address is private (Account → Calendar feed).
 */
export async function GET(_req: Request, { params }: RouteContext<"/cal/[token]">) {
  const { token } = await params;
  const clean = token.replace(/\.ics$/, "");
  if (!/^[a-f0-9]{32}$/.test(clean)) return new Response("Not found", { status: 404 });
  const db = createAdminClient();
  const { data: biz } = await db.from("businesses").select("owner_id, name, business_type, year_end_month, plan, plan_status, mtd_on, mtd_calendar").eq("calendar_token", clean).maybeSingle();
  if (!biz) return new Response("Not found", { status: 404 });
  if (!can(biz, "calendar")) return new Response("The calendar feed is on the Solo plan", { status: 402 });
  const owner = biz.owner_id;
  const since = new Date(Date.now() - 60 * 86_400_000).toISOString().slice(0, 10);
  const [{ data: tasks }, { data: projects }, { data: clients }, { data: invoices }, { data: quotes }] = await Promise.all([
    db.from("tasks").select("id, title, due, done, project_id, client_id, for_client").eq("owner_id", owner).not("due", "is", null).gte("due", since),
    db.from("projects").select("id, name, client_id, due, status").eq("owner_id", owner),
    db.from("clients").select("id, name").eq("owner_id", owner),
    db.from("invoices").select("id, number, total, due_date, client_id").eq("owner_id", owner).eq("status", "sent"),
    db.from("quotes").select("id, number, title, valid_until").eq("owner_id", owner).eq("status", "sent").not("valid_until", "is", null),
  ]);
  const base = await siteUrl();
  const client = (id: string | null) => clients?.find((c) => c.id === id)?.name ?? "";
  const project = (id: string | null) => projects?.find((p) => p.id === id);
  const ev: Ev[] = [];
  for (const t of tasks ?? []) {
    const p = project(t.project_id);
    ev.push({
      uid: `task-${t.id}`,
      date: t.due!,
      title: `${t.done ? "✓ " : ""}${t.for_client ? `Waiting on ${client(p?.client_id ?? null) || "client"}: ` : ""}${t.title}`,
      description: [client(p?.client_id ?? t.client_id), p?.name].filter(Boolean).join(" · "),
      url: p ? `${base}/app/projects/${p.id}` : `${base}/app/diary`,
    });
  }
  for (const p of projects ?? []) if (p.due && p.status !== "done") ev.push({ uid: `project-${p.id}`, date: p.due, title: `Deadline: ${p.name}`, description: client(p.client_id), url: `${base}/app/projects/${p.id}` });
  for (const i of invoices ?? []) ev.push({ uid: `invoice-${i.id}`, date: i.due_date, title: `Invoice ${i.number} due (£${Number(i.total).toFixed(2)})`, description: client(i.client_id), url: `${base}/app/invoices/${i.id}` });
  for (const q of quotes ?? []) ev.push({ uid: `quote-${q.id}`, date: q.valid_until!, title: `Quote ${q.number} expires`, description: q.title, url: `${base}/app/quotes/${q.id}` });
  if (biz.business_type === "limited") {
    const cy = companyYear(biz.year_end_month ?? 3);
    ev.push({ uid: `ct-accounts-${cy.to}`, date: cy.accountsBy, title: "Company accounts due at Companies House" });
    ev.push({ uid: `ct-pay-${cy.to}`, date: cy.payBy, title: "Pay Corporation Tax" });
    ev.push({ uid: `ct-return-${cy.to}`, date: cy.returnBy, title: "Company Tax Return (CT600) due" });
  } else {
    const y = taxYear(currentTaxYear());
    ev.push({ uid: `sa-poa1-${y.startYear}`, date: y.poa1Due, title: "Self Assessment: pay balance + 1st payment on account" });
    ev.push({ uid: `sa-poa2-${y.startYear}`, date: y.poa2Due, title: "Self Assessment: 2nd payment on account" });
    ev.push({ uid: `sa-file-${y.startYear}`, date: y.filingDeadline, title: `File your ${y.label} tax return` });
    if (biz.mtd_on)
      for (const q of mtdQuarters(y.startYear, !!biz.mtd_calendar))
        ev.push({ uid: `mtd-${y.startYear}-q${q.n}`, date: q.due, title: `Making Tax Digital: send your Q${q.n} update`, description: `Year to date, to ${q.to}. Figures: DeskPop → Money → Tax.` });
  }

  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DeskPop//Diary//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${esc(`${biz.name || "DeskPop"} diary`)}`,
    "X-PUBLISHED-TTL:PT1H",
    ...ev.flatMap((e) => [
      "BEGIN:VEVENT",
      `UID:${e.uid}@deskpop.co.uk`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(e.date)}`,
      `DTEND;VALUE=DATE:${ymd(nextDay(e.date))}`,
      fold(`SUMMARY:${esc(e.title)}`),
      ...(e.description ? [fold(`DESCRIPTION:${esc(e.description)}`)] : []),
      ...(e.url ? [fold(`URL:${e.url}`)] : []),
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ];
  return new Response(lines.join("\r\n") + "\r\n", { headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, max-age=900" } });
}

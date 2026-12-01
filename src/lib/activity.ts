import "server-only";
import type { createClient } from "@/lib/supabase/server";
import { isoDaysFromToday, todayIso } from "@/lib/tax";

export type ActivityItem = { at: string; text: string; sub: string; href: string; tone: "good" | "bad" | "brand" | "muted" };
export type DueItem = { date: string; text: string; sub: string; href: string };

type Db = Awaited<ReturnType<typeof createClient>>;
type ProjectRef = { id: string; name: string; clients: { name: string } | null } | null;

/** What clients did lately (their messages, approvals, change requests, comments, quote replies, ticked requests) and what's due today or overdue. */
export async function loadActivity(supabase: Db) {
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const today = todayIso();
  const [{ data: msgs }, { data: proofs }, { data: comments }, { data: quotes }, { data: ticked }, { data: tasks }, { data: invoices }] = await Promise.all([
    supabase.from("messages").select("body, author, created_at, projects(id, name, clients(name))").eq("from_client", true).gte("created_at", since).limit(30),
    supabase.from("proofs").select("version, status, responded_by, responded_at, projects(id, name, clients(name))").not("responded_at", "is", null).gte("responded_at", since).limit(30),
    supabase.from("proof_comments").select("body, author, created_at, proofs(version, projects(id, name, clients(name)))").eq("from_client", true).gte("created_at", since).limit(30),
    supabase.from("quotes").select("id, number, title, status, accepted_by, responded_at, clients(name)").not("responded_at", "is", null).gte("responded_at", since).limit(30),
    supabase.from("tasks").select("title, done_at, projects(id, name, clients(name))").eq("for_client", true).eq("done", true).gte("done_at", since).limit(30),
    supabase.from("tasks").select("title, due, project_id, client_id").eq("done", false).eq("for_client", false).not("due", "is", null).lte("due", today).limit(30),
    supabase.from("invoices").select("id, number, due_date, clients(name)").eq("status", "sent").lt("due_date", today).limit(30),
  ]);
  const where = (p: ProjectRef) => [p?.clients?.name, p?.name].filter(Boolean).join(" · ");
  const clip = (s: string) => (s.length > 90 ? `${s.slice(0, 90)}…` : s);

  const items: ActivityItem[] = [
    ...(msgs ?? []).map((m) => {
      const p = m.projects as unknown as ProjectRef;
      return { at: m.created_at, text: `${m.author || "Client"}: “${clip(m.body)}”`, sub: where(p), href: `/app/projects/${p?.id}?tab=messages`, tone: "brand" as const };
    }),
    ...(proofs ?? []).map((x) => {
      const p = x.projects as unknown as ProjectRef;
      return {
        at: x.responded_at!,
        text: x.status === "approved" ? `${x.responded_by || "Client"} approved proof v${x.version}` : `${x.responded_by || "Client"} asked for changes on v${x.version}`,
        sub: where(p),
        href: `/app/projects/${p?.id}?tab=proofs`,
        tone: x.status === "approved" ? ("good" as const) : ("bad" as const),
      };
    }),
    ...(comments ?? []).map((c) => {
      const pr = c.proofs as unknown as { version: number; projects: ProjectRef } | null;
      return { at: c.created_at, text: `${c.author || "Client"} on proof v${pr?.version}: “${clip(c.body)}”`, sub: where(pr?.projects ?? null), href: `/app/projects/${pr?.projects?.id}?tab=proofs`, tone: "brand" as const };
    }),
    ...(quotes ?? []).map((q) => ({
      at: q.responded_at!,
      text: `${q.accepted_by || "Client"} ${q.status === "accepted" ? "accepted" : "declined"} quote ${q.number}`,
      sub: [(q.clients as unknown as { name: string } | null)?.name, q.title].filter(Boolean).join(" · "),
      href: `/app/quotes/${q.id}`,
      tone: q.status === "accepted" ? ("good" as const) : ("bad" as const),
    })),
    ...(ticked ?? []).map((t) => {
      const p = t.projects as unknown as ProjectRef;
      return { at: t.done_at!, text: `${p?.clients?.name ?? "Client"} ticked off “${clip(t.title)}”`, sub: p?.name ?? "", href: `/app/projects/${p?.id}`, tone: "good" as const };
    }),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const due: DueItem[] = [
    ...(invoices ?? []).map((i) => ({ date: i.due_date, text: `Invoice ${i.number} is overdue`, sub: (i.clients as unknown as { name: string } | null)?.name ?? "", href: `/app/invoices/${i.id}` })),
    ...(tasks ?? []).map((t) => ({ date: t.due!, text: t.title, sub: t.due! < today ? "Overdue to-do" : "Due today", href: t.project_id ? `/app/projects/${t.project_id}` : "/app/diary" })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  return { items, due, soon: isoDaysFromToday(0) };
}

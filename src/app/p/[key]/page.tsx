import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InvoiceBadge, ProjectBadge } from "@/components/badges";
import { AutoCheck, Submit } from "@/components/ui";
import { date, money, relDays } from "@/lib/format";
import { getPortalClient, isUnlocked } from "@/lib/portal";
import { createAdminClient } from "@/lib/supabase/server";
import type { Invoice, Message, Project, Task } from "@/lib/types";
import { clientMessage, clientToggleTask, lock } from "./actions";
import { PinForm } from "./PinForm";

export const metadata: Metadata = { title: "Your projects", robots: { index: false, follow: false } };

export default async function PortalPage({ params }: PageProps<"/p/[key]">) {
  const { key } = await params;
  const client = await getPortalClient(key);
  if (!client) notFound();
  const db = createAdminClient();
  const { data: business } = await db.from("businesses").select("name, email, payment_details").eq("owner_id", client.owner_id).maybeSingle();
  const from = business?.name || "your designer";

  if (!(await isUnlocked(client))) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="card w-full max-w-xs space-y-4 p-6 text-center">
          <p className="text-sm text-muted">{from}</p>
          <h1 className="text-xl font-semibold">{client.name}</h1>
          <p className="text-sm text-muted">Enter the PIN you were given to see your projects.</p>
          <PinForm portalKey={key} />
        </div>
      </div>
    );
  }

  const { data: projects } = await db
    .from("projects")
    .select("*")
    .eq("client_id", client.id)
    .eq("shared", true)
    .neq("status", "enquiry")
    .order("status")
    .order("due", { nullsFirst: false })
    .returns<Project[]>();
  const ids = (projects ?? []).map((p) => p.id);
  const [{ data: tasks }, { data: messages }, { data: invoices }] = await Promise.all([
    db.from("tasks").select("*").in("project_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]).eq("visible_to_client", true).order("done").order("position").returns<Task[]>(),
    db.from("messages").select("*").in("project_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]).order("created_at").returns<Message[]>(),
    db.from("invoices").select("*").eq("client_id", client.id).neq("status", "draft").order("issue_date", { ascending: false }).returns<Invoice[]>(),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const open = (projects ?? []).filter((p) => p.status !== "done");
  const done = (projects ?? []).filter((p) => p.status === "done");

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-sm text-muted">{from}</p>
          <h1 className="h1">{client.name}</h1>
        </div>
        <form action={lock.bind(null, key)}>
          <button className="text-sm text-muted hover:text-ink">Lock</button>
        </form>
      </header>

      {open.map((p) => {
        const theirs = (tasks ?? []).filter((t) => t.project_id === p.id && t.for_client);
        const ours = (tasks ?? []).filter((t) => t.project_id === p.id && !t.for_client);
        const thread = (messages ?? []).filter((m) => m.project_id === p.id);
        return (
          <section key={p.id} className="card space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-lg font-semibold">{p.name}</h2>
              <ProjectBadge status={p.status} />
              {p.due && <span className="text-sm text-muted">due {date(p.due)}</span>}
            </div>

            {theirs.length > 0 && (
              <div className="rounded-md bg-warn-soft/60 p-4">
                <p className="mb-2 text-sm font-semibold">What {from} needs from you</p>
                <ul className="space-y-2">
                  {theirs.map((t) => (
                    <li key={t.id} className="flex items-center gap-3 text-sm">
                      <AutoCheck checked={t.done} label={t.title} onSave={clientToggleTask.bind(null, key, p.id, t.id)} />
                      <span className={t.done ? "text-muted line-through" : ""}>{t.title}</span>
                      {t.due && !t.done && <span className={`ml-auto text-xs ${t.due < today ? "font-semibold text-bad" : "text-muted"}`}>{relDays(t.due)}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {ours.length > 0 && (
              <div>
                <p className="label">
                  Progress · {ours.filter((t) => t.done).length} of {ours.length} done
                </p>
                <div className="mb-2 h-2 overflow-hidden rounded-full bg-line">
                  <div className="h-full rounded-full bg-good" style={{ width: `${(ours.filter((t) => t.done).length / ours.length) * 100}%` }} />
                </div>
                <ul className="space-y-1 text-sm">
                  {ours.map((t) => (
                    <li key={t.id} className={t.done ? "text-muted line-through" : ""}>
                      {t.done ? "✓" : "○"} {t.title}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-2">
              <p className="label">Messages</p>
              {thread.map((m) => (
                <div key={m.id} className={`max-w-[85%] rounded-md px-4 py-2.5 text-sm ${m.from_client ? "ml-auto bg-brand-soft" : "bg-paper"}`}>
                  <p className="text-xs font-semibold text-muted">
                    {m.author} · {date(m.created_at)}
                  </p>
                  <p className="whitespace-pre-wrap">{m.body}</p>
                </div>
              ))}
              <form action={clientMessage.bind(null, key, p.id)} className="space-y-2">
                <textarea name="body" required rows={2} className="input" placeholder={`Message ${from}`} aria-label="Message" />
                <Submit className="btn" pendingText="Sending…">
                  Send
                </Submit>
              </form>
            </div>
          </section>
        );
      })}
      {!open.length && <p className="card text-sm text-muted">No projects on the go right now.</p>}

      {(invoices?.length ?? 0) > 0 && (
        <section className="card">
          <h2 className="h2 mb-2">Invoices</h2>
          <ul className="divide-y divide-line text-sm">
            {invoices!.map((i) => (
              <li key={i.id}>
                <Link href={`/p/${key}/invoices/${i.id}`} className="flex items-center gap-3 py-2.5 hover:text-brand">
                  <span className="font-semibold">{i.number}</span>
                  <span className="text-muted">{i.status === "paid" ? `paid ${date(i.paid_date)}` : `due ${date(i.due_date)}`}</span>
                  <span className="ml-auto">{money(i.total)}</span>
                  <InvoiceBadge status={i.status} dueDate={i.due_date} />
                  <span className="text-muted" aria-hidden>›</span>
                </Link>
              </li>
            ))}
          </ul>
          {business?.payment_details && invoices!.some((i) => i.status === "sent") && (
            <div className="mt-3 rounded-md bg-paper p-3 text-sm">
              <p className="label">How to pay</p>
              <p className="whitespace-pre-line">{business.payment_details}</p>
            </div>
          )}
        </section>
      )}

      {done.length > 0 && (
        <p className="text-sm text-muted">Finished: {done.map((p) => p.name).join(", ")}</p>
      )}
      {business?.email && (
        <p className="text-center text-sm text-muted">
          Questions? <a href={`mailto:${business.email}`} className="link">{business.email}</a>
        </p>
      )}
    </div>
  );
}

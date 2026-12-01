import type { TimelineEvent } from "@/components/ProjectTimeline";
import type { Invoice, Proof, Quote, Task } from "@/lib/types";

/** A project's milestones for the timeline. `forClient` leaves out your private to-dos and drafts. */
export function projectEvents({
  tasks,
  proofs,
  invoices,
  quotes,
  forClient = false,
}: {
  tasks: Task[];
  proofs: Proof[];
  invoices: Pick<Invoice, "number" | "status" | "issue_date" | "due_date" | "paid_date">[];
  quotes: Pick<Quote, "number" | "status" | "responded_at">[];
  forClient?: boolean;
}): TimelineEvent[] {
  const ev: TimelineEvent[] = [];
  for (const q of quotes) if (q.status === "accepted" && q.responded_at) ev.push({ date: q.responded_at.slice(0, 10), kind: "quote", label: `Quote ${q.number} accepted` });
  for (const p of proofs) {
    ev.push({ date: p.created_at.slice(0, 10), kind: "proof", label: `v${p.version}${p.title ? ` ${p.title}` : ""} sent for approval` });
    if (p.responded_at && p.status !== "waiting")
      ev.push({ date: p.responded_at.slice(0, 10), kind: p.status === "approved" ? "approved" : "changes", label: `v${p.version} ${p.status === "approved" ? "approved" : "changes asked"}${p.responded_by ? ` by ${p.responded_by}` : ""}` });
  }
  for (const i of invoices) {
    if (i.status === "draft") continue;
    ev.push({ date: i.issue_date, kind: "invoice", label: `Invoice ${i.number} sent` });
    if (i.status === "paid" && i.paid_date) ev.push({ date: i.paid_date, kind: "paid", label: `Invoice ${i.number} paid` });
    else ev.push({ date: i.due_date, kind: "invoice", label: `Invoice ${i.number} due`, done: false });
  }
  for (const t of tasks) {
    if (forClient && !t.visible_to_client) continue;
    const kind = t.for_client ? "request" : "todo";
    const who = t.for_client ? (forClient ? "You: " : "Client: ") : "";
    if (t.done && t.done_at) ev.push({ date: t.done_at.slice(0, 10), kind, label: `${who}${t.title} ✓` });
    else if (!t.done && t.due) ev.push({ date: t.due, kind, label: `${who}${t.title}`, done: false, taskId: forClient ? undefined : t.id });
  }
  return ev;
}

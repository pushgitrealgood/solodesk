import { PROJECT_STATUS, CLIENT_STATUS, type ProjectStatus, type ClientStatus, type InvoiceStatus, type QuoteStatus } from "@/lib/types";

const projectTone: Record<ProjectStatus, string> = {
  enquiry: "bg-brand-soft text-brand",
  quoted: "bg-warn-soft text-warn",
  active: "bg-good-soft text-good",
  on_hold: "bg-line text-muted",
  done: "bg-line text-muted",
};
export const ProjectBadge = ({ status }: { status: ProjectStatus }) => <span className={`pill ${projectTone[status]}`}>{PROJECT_STATUS[status]}</span>;

const clientTone: Record<ClientStatus, string> = { lead: "bg-brand-soft text-brand", active: "bg-good-soft text-good", past: "bg-line text-muted" };
export const ClientBadge = ({ status }: { status: ClientStatus }) => <span className={`pill ${clientTone[status]}`}>{CLIENT_STATUS[status]}</span>;

export function InvoiceBadge({ status, dueDate }: { status: InvoiceStatus; dueDate: string }) {
  const overdue = status === "sent" && dueDate < new Date().toISOString().slice(0, 10);
  if (overdue) return <span className="pill bg-bad-soft text-bad">Overdue</span>;
  const tone = { draft: "bg-line text-muted", sent: "bg-warn-soft text-warn", paid: "bg-good-soft text-good" }[status];
  const label = { draft: "Draft", sent: "Sent", paid: "Paid" }[status];
  return <span className={`pill ${tone}`}>{label}</span>;
}

const quoteTone: Record<QuoteStatus, string> = { draft: "bg-line text-muted", sent: "bg-warn-soft text-warn", accepted: "bg-good-soft text-good", declined: "bg-bad-soft text-bad" };
const quoteLabel: Record<QuoteStatus, string> = { draft: "Draft", sent: "Sent", accepted: "Accepted", declined: "Declined" };
export const QuoteBadge = ({ status }: { status: QuoteStatus }) => <span className={`pill ${quoteTone[status]}`}>{quoteLabel[status]}</span>;

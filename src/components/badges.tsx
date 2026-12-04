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

/**
 * Whether the client sees this project on their client page: the page has to be on (a PIN set), the project shared,
 * and past the enquiry stage. `why` adds the reason when it's hidden (for the project's own page).
 */
export function clientPageState(p: { shared: boolean; status: ProjectStatus }, portalOn: boolean) {
  if (!portalOn) return { on: false, why: "their client page is off" };
  if (!p.shared) return { on: false, why: "turned off in this project's settings" };
  if (p.status === "enquiry") return { on: false, why: "enquiries aren't shown" };
  return { on: true, why: "" };
}

export function ClientPageBadge({ project, portalOn, why = false }: { project: { shared: boolean; status: ProjectStatus }; portalOn: boolean; why?: boolean }) {
  const s = clientPageState(project, portalOn);
  if (s.on)
    return (
      <span className="pill gap-1 bg-white text-good ring-1 ring-good/40" title="Your client sees this project, its shared to-dos, approvals and invoices on their client page">
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current stroke-[1.5]">
          <path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8Z" />
          <circle cx="8" cy="8" r="2" />
        </svg>
        Showing on client page
      </span>
    );
  if (!why) return null;
  return <span className="pill bg-white text-muted ring-1 ring-line">Not on client page · {s.why}</span>;
}

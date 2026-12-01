import { ProofView } from "@/components/ProofView";
import { Timer } from "@/components/Timer";
import { ActionButton, Submit } from "@/components/ui";
import { Reveal } from "@/components/Reveal";
import { ProofForm } from "@/components/Uploads";
import { date, hm, money } from "@/lib/format";
import { PROOF_STATUS } from "@/lib/proofs";
import type { Project, Proof, TimeEntry } from "@/lib/types";
import { addTime, deleteProof, deleteTime, invoiceTime } from "../../actions";

/** Proofs for a project: the latest shown, older versions listed, and a form for the next version. */
export function ProofsPanel({ project, proofs, userId, portalOn }: { project: Project; proofs: Proof[]; userId: string; portalOn: boolean }) {
  const [latest, ...older] = [...proofs].sort((a, b) => b.version - a.version);
  const fileHref = (p: Proof) => (p.file_path ? `/app/files?path=${encodeURIComponent(p.file_path)}` : null);
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted">
        {!portalOn || !project.shared
          ? "Turn on the client page (and share this project in Settings) so they can approve proofs there."
          : "A Figma link, image or PDF. The client approves it or asks for changes on their page."}
      </p>
      {!latest && <p className="text-sm text-muted">No proofs yet.</p>}
      {latest && (
        <div className="space-y-2 rounded-md border border-line p-3">
          <ProofLine proof={latest} />
          <ProofView proof={latest} fileHref={fileHref(latest)} />
        </div>
      )}
      {older.length > 0 && (
        <ul className="space-y-1">
          {older.map((p) => (
            <li key={p.id}>
              <ProofLine proof={p} href={p.url ?? fileHref(p)} />
            </li>
          ))}
        </ul>
      )}
      <Reveal label={latest ? `+ New version (v${latest.version + 1})` : "+ Send a proof for approval"} primary={!latest}>
        <ProofForm projectId={project.id} userId={userId} />
      </Reveal>
    </div>
  );
}

function ProofLine({ proof: p, href }: { proof: Proof; href?: string | null }) {
  const s = PROOF_STATUS[p.status];
  return (
    <div className="group space-y-0.5 text-sm">
      <p className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">v{p.version}</span>
        {href ? (
          <a href={href} target="_blank" rel="noreferrer" className="hover:text-brand">
            {p.title || "Proof"} ↗
          </a>
        ) : (
          <span>{p.title || "Proof"}</span>
        )}
        <span className={`pill ${s.tone}`}>{s.label}</span>
        <span className="text-xs text-muted">{date(p.created_at)}</span>
        <span className="ml-auto opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
          <ActionButton action={deleteProof.bind(null, p.id)} confirmText={`Delete proof v${p.version}?`} className="btn-danger px-1.5 py-0 text-xs">
            ✕
          </ActionButton>
        </span>
      </p>
      {p.note && <p className="text-muted">{p.note}</p>}
      {p.responded_at && (
        <p className={p.status === "approved" ? "text-good" : "text-bad"}>
          {p.status === "approved" ? "Approved" : "Changes asked"} by {p.responded_by} on {date(p.responded_at)}
          {p.client_comment && <span className="block whitespace-pre-wrap text-ink">“{p.client_comment}”</span>}
        </p>
      )}
    </div>
  );
}

/** Time on a project: timer, entries, add by hand, invoice the hours. */
export function TimePanel({ project, entries }: { project: Project; entries: TimeEntry[] }) {
  const running = entries.find((e) => e.running_since);
  const total = entries.reduce((s, e) => s + e.minutes, 0);
  const open = entries.filter((e) => !e.invoice_id && !e.running_since && e.minutes > 0);
  const openMinutes = open.reduce((s, e) => s + e.minutes, 0);
  const rate = project.hourly_rate != null ? Number(project.hourly_rate) : null;
  const recent = [...entries].filter((e) => !e.running_since).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-semibold text-muted">
        Logged {hm(total)} h logged{rate != null ? ` · ${money(rate)}/h` : ""}
        {project.quote != null && total > 0 ? ` · earning ${money(Number(project.quote) / (total / 60))}/h on the price` : ""}
      </h3>
      <div className="flex flex-wrap items-center gap-2">
        <Timer projectId={project.id} runningSince={running?.running_since ?? null} baseMinutes={running?.minutes ?? 0} />
        <Reveal label="+ Log time">
          <form action={addTime} className="flex flex-wrap gap-1.5">
            <input type="hidden" name="project_id" value={project.id} />
            <input name="duration" required autoFocus className="input w-20" placeholder="1:30" aria-label="Time (hours, or h:mm)" />
            <input name="date" type="date" className="input w-40" aria-label="Date" />
            <input name="note" className="input min-w-40 flex-1" placeholder="What on" aria-label="What on" />
            <Submit pendingText="…">Log</Submit>
          </form>
        </Reveal>
        {openMinutes > 0 && (
          <form action={invoiceTime.bind(null, project.id)} className="ml-auto">
            <Submit className="btn-quiet py-1" pendingText="Creating…">
              Invoice {hm(openMinutes)} h{rate != null ? ` (${money((openMinutes / 60) * rate)})` : ""}
            </Submit>
          </form>
        )}
      </div>
      {rate == null && openMinutes > 0 && <p className="text-xs text-muted">Set an hourly rate in the project&apos;s Settings to price invoiced hours.</p>}
      {recent.length > 0 && (
        <ul className="text-sm">
          {recent.map((e) => (
            <li key={e.id} className="group flex items-center gap-3 py-0.5">
              <span className="w-24 text-muted">{date(e.date)}</span>
              <span className="w-12 tabular-nums">{hm(e.minutes)}</span>
              <span className="flex-1 truncate text-muted">{e.note}</span>
              {e.invoice_id ? (
                <a href={`/app/invoices/${e.invoice_id}`} className="text-xs text-muted hover:text-brand">
                  invoiced
                </a>
              ) : (
                <span className="opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                  <ActionButton action={deleteTime.bind(null, e.id)} className="btn-danger px-1.5 py-0 text-xs">
                    ✕
                  </ActionButton>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

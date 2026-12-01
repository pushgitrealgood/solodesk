import { ProofView } from "@/components/ProofView";
import { date } from "@/lib/format";
import { PROOF_STATUS } from "@/lib/proofs";
import type { Proof } from "@/lib/types";
import { respondProof } from "./actions";

/** The latest proof on a project, for the client: look, then approve or ask for changes. */
export function PortalProof({ portalKey, proof, from, name }: { portalKey: string; proof: Proof; from: string; name: string }) {
  const fileHref = proof.file_path ? `/p/${portalKey}/proofs/${proof.id}` : null;
  const s = PROOF_STATUS[proof.status];
  return (
    <div className={`space-y-3 rounded-md border p-4 ${proof.status === "waiting" ? "border-brand/40 bg-brand-soft/40" : "border-line"}`}>
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold">
          {proof.status === "waiting" ? `${from} would like your approval` : "Latest proof"}: {proof.title || "proof"} (v{proof.version})
        </span>
        <span className={`pill ${s.tone}`}>{s.label}</span>
      </p>
      {proof.note && <p className="text-sm">{proof.note}</p>}
      <ProofView proof={proof} fileHref={fileHref} tall />
      {proof.status === "waiting" ? (
        <form action={respondProof.bind(null, portalKey, proof.id)} className="space-y-2">
          <textarea name="comment" rows={2} className="input" placeholder="Comments (needed if you'd like changes)" aria-label="Comments" />
          <div className="flex flex-wrap items-center gap-2">
            <input name="name" className="input w-44" defaultValue={name} placeholder="Your name" aria-label="Your name" />
            <button name="decision" value="approved" className="btn">
              Approve
            </button>
            <button name="decision" value="changes" className="btn-quiet">
              Ask for changes
            </button>
          </div>
        </form>
      ) : (
        proof.responded_at && (
          <p className="text-sm text-muted">
            {s.label} by {proof.responded_by} on {date(proof.responded_at)}
            {proof.client_comment && `: “${proof.client_comment}”`}
          </p>
        )
      )}
    </div>
  );
}

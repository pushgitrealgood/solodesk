import Link from "next/link";
import { PROOF_STATUS } from "@/lib/proofs";
import type { Proof } from "@/lib/types";

/** On the client's page: the latest proof for a project, linking to its proofs page. */
export function PortalProof({ portalKey, proof, from }: { portalKey: string; proof: Proof; from: string }) {
  const s = PROOF_STATUS[proof.status];
  const waiting = proof.status === "waiting";
  return (
    <Link
      href={`/p/${portalKey}/proofs/${proof.project_id}`}
      className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border p-4 transition hover:border-edge ${waiting ? "border-brand/40 bg-brand-soft/50" : "border-line"}`}
    >
      <span className="font-semibold">
        {waiting ? `${from} would like your approval` : "Latest for approval"}: v{proof.version}
        {proof.title && ` · ${proof.title}`}
      </span>
      <span className={`pill ${s.tone}`}>{s.label}</span>
      <span className={`ml-auto text-sm ${waiting ? "btn" : "text-muted"}`}>{waiting ? "Review →" : "Open →"}</span>
    </Link>
  );
}

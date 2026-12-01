import { figmaEmbed } from "@/lib/proofs";
import { WebsitePreview } from "./WebsitePreview";
import type { Proof } from "@/lib/types";

/** Shows a proof: Figma embedded, images inline, anything else (PDF, other links) as a link. `fileHref` opens the stored file. */
export function ProofView({ proof, fileHref, tall }: { proof: Proof; fileHref: string | null; tall?: boolean }) {
  if (proof.kind === "website" && proof.url) return <WebsitePreview url={proof.url} title={proof.title || `Version ${proof.version}`} tall={tall} />;
  const embed = figmaEmbed(proof.url);
  if (embed) {
    return (
      <div className="space-y-1">
        <iframe src={embed} title={proof.title || `Proof v${proof.version}`} allowFullScreen className={`w-full rounded-md border border-line ${tall ? "h-[28rem]" : "h-72"}`} />
        <a href={proof.url!} target="_blank" rel="noreferrer" className="link text-xs">
          Open in Figma ↗
        </a>
      </div>
    );
  }
  if (proof.file_path && fileHref && proof.file_type?.startsWith("image/")) {
    return (
      <a href={fileHref} target="_blank" rel="noreferrer" className="block">
        {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed storage URL */}
        <img src={fileHref} alt={proof.title || `Proof v${proof.version}`} className={`w-full rounded-md border border-line object-contain ${tall ? "max-h-[28rem]" : "max-h-72"}`} />
      </a>
    );
  }
  const href = proof.url ?? fileHref;
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className="btn-quiet">
      {proof.file_type === "application/pdf" ? "Open the PDF ↗" : "Open the link ↗"}
    </a>
  ) : null;
}

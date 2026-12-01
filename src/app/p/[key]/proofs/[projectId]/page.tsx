import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ProofThread } from "@/components/ProofThread";
import { date } from "@/lib/format";
import { getPortalClient, isUnlocked } from "@/lib/portal";
import { createAdminClient } from "@/lib/supabase/server";
import type { Proof, ProofComment } from "@/lib/types";
import { clientProofComment, respondProof } from "../../actions";

export const metadata: Metadata = { title: "Proofs", robots: { index: false, follow: false } };

/** The client's view of a project's proofs: look, approve or ask for changes, and talk it through. */
export default async function PortalProofs({ params, searchParams }: PageProps<"/p/[key]/proofs/[projectId]">) {
  const { key, projectId } = await params;
  const { v } = await searchParams;
  const client = await getPortalClient(key);
  if (!client) notFound();
  if (!(await isUnlocked(client))) redirect(`/p/${key}`);
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) notFound();
  const db = createAdminClient();
  const { data: project } = await db.from("projects").select("id, name, owner_id").eq("id", projectId).eq("client_id", client.id).eq("shared", true).maybeSingle();
  if (!project) notFound();
  const [{ data: proofs }, { data: business }] = await Promise.all([
    db.from("proofs").select("*").eq("project_id", projectId).order("version").returns<Proof[]>(),
    db.from("businesses").select("name, your_name").eq("owner_id", project.owner_id).maybeSingle(),
  ]);
  const ids = (proofs ?? []).map((p) => p.id);
  const { data: comments } = await db.from("proof_comments").select("*").in("proof_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]).order("created_at").returns<ProofComment[]>();
  const latest = proofs?.at(-1);
  const designer = business?.your_name || business?.name || "Your designer";
  const me = client.contact_name || client.name;

  const status = !latest ? null : latest.status === "waiting" ? (
    <p className="rounded-md border border-brand/30 bg-brand-soft px-4 py-2.5 text-sm">
      {designer} would like your approval on <strong className="font-semibold">v{latest.version}</strong>. Have a look, then approve it or ask for changes.
    </p>
  ) : latest.status === "changes" ? (
    <p className="rounded-md border border-line bg-paper px-4 py-2.5 text-sm">
      You asked for changes on v{latest.version}. {designer} will send a new version here.
    </p>
  ) : (
    <p className="rounded-md border border-good/30 bg-good-soft px-4 py-2.5 text-sm text-good">
      You approved v{latest.version} on {date(latest.responded_at)}. Thank you.
    </p>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6">
      <header className="space-y-1">
        <p className="text-sm text-muted">
          <Link href={`/p/${key}`} className="hover:text-ink">
            ← {client.name}
          </Link>
        </p>
        <h1 className="h1">{project.name}: approvals</h1>
      </header>
      <ProofThread
        proofs={proofs ?? []}
        comments={comments ?? []}
        selected={Number(v) || null}
        hrefFor={(n) => `/p/${key}/proofs/${projectId}?v=${n}`}
        fileHref={(p) => (p.file_path ? `/p/${key}/files/${p.id}` : null)}
        viewer="client"
        designerName={designer}
        clientName={me}
        status={status}
        composer={
          latest && (
            <form action={clientProofComment.bind(null, key, latest.id)} className="space-y-2">
              <textarea
                name="comment"
                rows={3}
                className="input"
                placeholder={latest.status === "waiting" ? "Your thoughts. Asking for changes? Put each change on its own line." : `Message ${designer} about v${latest.version}`}
                aria-label="Message"
              />
              <input type="hidden" name="name" value={me} />
              {latest.status === "waiting" ? (
                <div className="flex flex-wrap gap-2">
                  <button formAction={respondProof.bind(null, key, latest.id, "approved")} className="btn">
                    ✓ Approve v{latest.version}
                  </button>
                  <button formAction={respondProof.bind(null, key, latest.id, "changes")} className="btn-quiet">
                    Ask for changes
                  </button>
                  <button className="btn-quiet ml-auto">Just comment</button>
                </div>
              ) : (
                <button className="btn-quiet">Send</button>
              )}
            </form>
          )
        }
      />
    </div>
  );
}

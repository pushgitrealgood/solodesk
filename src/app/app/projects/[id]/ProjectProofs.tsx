import Link from "next/link";
import { ProofThread } from "@/components/ProofThread";
import { Reveal } from "@/components/Reveal";
import { RichTextarea } from "@/components/RichTextarea";
import { ActionButton, Submit } from "@/components/ui";
import { ProofForm } from "@/components/Uploads";
import { date } from "@/lib/format";
import { requireUser } from "@/lib/supabase/server";
import type { Client, Project, Proof, ProofComment } from "@/lib/types";
import { addProofComment, deleteProof } from "../../actions";

/** A project's proofs (the project page's Proofs tab): the design, its versions, and the back-and-forth with the client. */
export async function ProjectProofs({ project, v }: { project: Project; v?: string }) {
  const id = project.id;
  const { supabase, userId } = await requireUser();
  const [{ data: client }, { data: proofs }, { data: business }] = await Promise.all([
    project.client_id ? supabase.from("clients").select("*").eq("id", project.client_id).maybeSingle<Client>() : Promise.resolve({ data: null }),
    supabase.from("proofs").select("*").eq("project_id", id).order("version").returns<Proof[]>(),
    supabase.from("businesses").select("your_name, name").eq("owner_id", userId).maybeSingle(),
  ]);
  const ids = (proofs ?? []).map((p) => p.id);
  const { data: comments } = await supabase.from("proof_comments").select("*").in("proof_id", ids).order("created_at").returns<ProofComment[]>();
  const latest = proofs?.at(-1);
  const who = client?.contact_name || client?.name || "The client";
  const canSee = !!client?.pin_hash && project.shared;

  const status = !latest ? null : latest.status === "waiting" ? (
    <Banner tone="warn">
      Waiting for {who} to look at <strong className="font-semibold">v{latest.version}</strong>.
    </Banner>
  ) : latest.status === "changes" ? (
    <Banner tone="bad">
      {who} asked for changes on <strong className="font-semibold">v{latest.version}</strong>. Reply below, or send v{latest.version + 1}.
    </Banner>
  ) : (
    <Banner tone="good">
      {latest.responded_by || who} approved <strong className="font-semibold">v{latest.version}</strong> on {date(latest.responded_at)}.
    </Banner>
  );

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <p className="mr-auto text-sm text-muted">A Figma link, image or PDF. {who} approves it or asks for changes on their client page.</p>
          <Reveal label={latest ? `+ Send v${latest.version + 1}` : "+ Send the first proof"} primary>
            <ProofForm projectId={project.id} userId={userId} />
          </Reveal>
        </div>
        {!canSee && (
          <p className="text-sm text-warn">
            {client ? `${who} can't see proofs yet: ` : "No client on this project. "}
            {client && !client.pin_hash && (
              <Link href={`/app/clients/${client.id}/details`} className="link">
                turn on their client page
              </Link>
            )}
            {client?.pin_hash && !project.shared && (
              <Link href={`/app/projects/${project.id}?tab=settings`} className="link">
                show this project on their client page
              </Link>
            )}
            .
          </p>
        )}
      </header>

      <ProofThread
        proofs={proofs ?? []}
        comments={comments ?? []}
        selected={Number(v) || null}
        hrefFor={(n) => `/app/projects/${project.id}?tab=proofs&v=${n}`}
        fileHref={(p) => (p.file_path ? `/app/files?path=${encodeURIComponent(p.file_path)}` : null)}
        viewer="designer"
        designerName={business?.your_name || business?.name || "You"}
        clientName={who}
        status={status}
        composer={
          latest && (
            <form action={addProofComment} className="space-y-2">
              <input type="hidden" name="proof_id" value={latest.id} />
              <RichTextarea name="body" required placeholder={`Reply to ${who} about v${latest.version}`} label="Reply" />
              <Submit pendingText="Sending…">Send reply</Submit>
            </form>
          )
        }
      />

      {(proofs?.length ?? 0) > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-muted hover:text-ink">Manage versions</summary>
          <ul className="mt-2 max-w-md divide-y divide-line border-y border-line">
            {proofs!.map((p) => (
              <li key={p.id} className="flex items-center gap-2 py-1.5">
                <span className="font-medium">v{p.version}</span>
                <span className="flex-1 truncate text-muted">{p.title || p.url || "file"}</span>
                <ActionButton action={deleteProof.bind(null, p.id)} confirmText={`Delete v${p.version} and its comments?`} className="btn-danger px-2 py-0.5 text-xs">
                  Delete
                </ActionButton>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Banner({ tone, children }: { tone: "warn" | "bad" | "good"; children: React.ReactNode }) {
  const cls = { warn: "border-warn/30 bg-warn-soft text-warn", bad: "border-bad/30 bg-bad-soft text-bad", good: "border-good/30 bg-good-soft text-good" }[tone];
  return <p className={`rounded-md border px-4 py-2.5 text-sm ${cls}`}>{children}</p>;
}

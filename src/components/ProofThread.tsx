import Link from "next/link";
import { ChangeList } from "@/components/ChangeList";
import { RichText } from "@/components/RichText";
import { Clamp } from "@/components/Clamp";
import { ProofView } from "@/components/ProofView";
import { date } from "@/lib/format";
import { PROOF_STATUS } from "@/lib/proofs";
import type { Proof, ProofComment } from "@/lib/types";

type Side = "designer" | "client";
type Event = { at: string; side: Side; who: string; kind: "version" | "approved" | "changes" | "comment"; version: number; title?: string; body?: string; proofId?: string };

/**
 * A project's proofs as one conversation: the chosen version large on the left (with version switchers),
 * and on the right everything that happened, in order: versions sent, approvals, change requests and replies.
 * `viewer` says whose page this is, so "You" is always the person reading.
 */
export function ProofThread({
  proofs,
  comments,
  selected,
  hrefFor,
  fileHref,
  viewer,
  designerName,
  clientName,
  composer,
  status,
}: {
  proofs: Proof[];
  comments: ProofComment[];
  selected: number | null;
  hrefFor: (version: number) => string;
  fileHref: (proof: Proof) => string | null;
  viewer: Side;
  designerName: string;
  clientName: string;
  composer: React.ReactNode;
  status?: React.ReactNode;
}) {
  const sorted = [...proofs].sort((a, b) => a.version - b.version);
  const latest = sorted.at(-1);
  const shown = sorted.find((p) => p.version === selected) ?? latest;
  const versionOf = (proofId: string) => sorted.find((p) => p.id === proofId)?.version ?? 0;

  const events: Event[] = [
    ...sorted.map((p): Event => ({ at: p.created_at, side: "designer", who: designerName, kind: "version", version: p.version, title: p.title, body: p.note })),
    ...sorted
      .filter((p) => p.responded_at && p.status !== "waiting")
      .map((p): Event => ({ at: p.responded_at!, side: "client", who: p.responded_by || clientName, kind: p.status as "approved" | "changes", version: p.version, body: p.client_comment, proofId: p.id })),
    ...comments.filter((c) => !c.is_change).map((c): Event => ({ at: c.created_at, side: c.from_client ? "client" : "designer", who: c.author || (c.from_client ? clientName : designerName), kind: "comment", version: versionOf(c.proof_id), body: c.body })),
  ].sort((a, b) => a.at.localeCompare(b.at));

  const name = (e: Event) => (e.side === viewer ? "You" : e.who);
  const changesFor = (proofId?: string) => comments.filter((c) => c.is_change && c.proof_id === proofId);

  // A long back-and-forth goes full width under the design, with older messages folded away, rather than a scrolling column.
  const long = events.length > 6;
  const recent = long ? events.slice(-4) : events;
  const earlier = long ? events.slice(0, -4) : [];
  const bubble = (e: Event, i: number) => (
    <li key={i} className={`flex ${e.side === viewer ? "justify-end" : ""}`}>
      <div
        className={`max-w-[92%] rounded-md border px-3 py-2 text-sm ${
          e.kind === "approved"
            ? "border-good/40 bg-good-soft"
            : e.kind === "changes"
              ? "border-bad/30 bg-bad-soft"
              : e.kind === "version"
                ? "border-line bg-paper"
                : e.side === viewer
                  ? "border-brand/20 bg-brand-soft/60"
                  : "border-line bg-white"
        }`}
      >
        <p className="mb-0.5 text-xs text-muted">
          <span className="font-medium text-ink">{name(e)}</span> · {date(e.at)} · v{e.version}
        </p>
        {e.kind === "version" && (
          <p className="font-medium">
            {name(e) === "You" ? "Sent" : "Sent you"} v{e.version}
            {e.title ? `: ${e.title}` : ""}
          </p>
        )}
        {e.kind === "approved" && <p className="font-medium text-good">✓ Approved v{e.version}</p>}
        {e.kind === "changes" && <p className="font-medium text-bad">Asked for changes on v{e.version}</p>}
        {e.kind === "changes" && changesFor(e.proofId).length > 0 ? (
          <ChangeList items={changesFor(e.proofId)} editable={viewer === "designer"} />
        ) : (
          e.body && (
            <Clamp>
              <RichText text={e.body} />
            </Clamp>
          )
        )}
      </div>
    </li>
  );

  return (
    <div className="space-y-4">
      {status}
      <div className={long ? "space-y-8" : "grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]"}>
        {/* the design */}
        <div className={`min-w-0 space-y-3 ${long ? "" : "lg:sticky lg:top-4 lg:self-start"}`}>
          {sorted.length > 1 && (
            <nav className="flex flex-wrap gap-1.5" aria-label="Versions">
              {sorted.map((p) => (
                <Link
                  key={p.id}
                  href={hrefFor(p.version)}
                  aria-current={p.id === shown?.id ? "page" : undefined}
                  className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-sm ${p.id === shown?.id ? "border-ink bg-white font-semibold" : "border-line text-muted hover:border-edge hover:text-ink"}`}
                >
                  v{p.version}
                  <span className={`size-1.5 rounded-full ${p.status === "approved" ? "bg-good" : p.status === "changes" ? "bg-bad" : "bg-warn"}`} />
                </Link>
              ))}
            </nav>
          )}
          {shown ? (
            <div className="space-y-2">
              <p className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">
                  v{shown.version}
                  {shown.title && ` · ${shown.title}`}
                </span>
                <span className={`pill ${PROOF_STATUS[shown.status].tone}`}>{PROOF_STATUS[shown.status].label}</span>
                <span className="text-xs text-muted">sent {date(shown.created_at)}</span>
                {shown.id !== latest?.id && <span className="text-xs text-warn">An older version: v{latest?.version} is the latest.</span>}
              </p>
              <ProofView proof={shown} fileHref={fileHref(shown)} tall />
            </div>
          ) : (
            <p className="rounded-md border border-dashed border-edge p-8 text-center text-sm text-muted">Nothing here yet.</p>
          )}
        </div>

        {/* the conversation */}
        <div className={`space-y-3 ${long ? "mx-auto max-w-3xl" : ""}`}>
          <h2 className="h2">Conversation</h2>
          {events.length ? (
            <>
              {earlier.length > 0 && (
                <details className="group">
                  <summary className="cursor-pointer list-none text-sm font-medium text-brand hover:underline [&::-webkit-details-marker]:hidden">
                    <span className="group-open:hidden">Show {earlier.length} earlier messages</span>
                    <span className="hidden group-open:inline">Hide earlier messages</span>
                  </summary>
                  <ol className="mt-3 space-y-3">{earlier.map(bubble)}</ol>
                </details>
              )}
              <ol className="space-y-3">{recent.map((e, i) => bubble(e, earlier.length + i))}</ol>
            </>
          ) : (
            <p className="text-sm text-muted">No messages yet.</p>
          )}
          {composer}
        </div>
      </div>
    </div>
  );
}

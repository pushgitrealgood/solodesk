"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { SendState } from "@/app/app/email-actions";
import { CopyButton, Submit } from "./ui";

/**
 * How a document reaches the client: on their client page (status Sent), by email (Resend, with its private link),
 * or by copying the private link yourself. Shows whether they've opened it.
 */
export function SendPanel({
  kind,
  draft,
  sendToPage,
  markSent,
  onPage = true,
  setOnPage,
  emailAction,
  emailReady,
  emailOff,
  clientName,
  clientEmail,
  portalOn,
  link,
  emailedAt,
  viewedAt,
  viewCount,
}: {
  kind: "invoice" | "quote";
  draft: boolean;
  sendToPage: () => Promise<void>;
  /** Mark it Sent without putting it on the client page (quotes). */
  markSent?: () => Promise<void>;
  /** Whether a sent one shows on the client page (quotes can be taken off). */
  onPage?: boolean;
  setOnPage?: (on: boolean) => Promise<void>;
  emailAction: (prev: SendState) => Promise<SendState>;
  emailReady: boolean;
  /** The business switched emailing clients off (Account → Connections). */
  emailOff?: boolean;
  clientName: string;
  clientEmail: string;
  portalOn: boolean;
  link: string;
  emailedAt: string | null;
  viewedAt: string | null;
  viewCount: number;
}) {
  const [state, email] = useActionState(emailAction, null);
  const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <section className="no-print grid gap-4 rounded-md border border-line p-4 text-sm md:grid-cols-3">
      <div className="space-y-1.5">
        <p className="font-semibold">Client page</p>
        {draft ? (
          <form action={sendToPage}>
            <Submit className="btn-quiet py-1">Send to client page</Submit>
          </form>
        ) : !onPage ? (
          <p className="text-muted">Sent, not on {clientName}&apos;s client page.</p>
        ) : portalOn ? (
          <p className="text-good">✓ Showing on {clientName}&apos;s client page</p>
        ) : (
          <p className="text-muted">Sent. Their client page is off, so email it or share the link.</p>
        )}
        {draft && markSent && (
          <form action={markSent}>
            <Submit className="link text-xs" pendingText="Marking…">
              Mark as sent (not on client page)
            </Submit>
          </form>
        )}
        {!draft && setOnPage && portalOn && (
          <form action={setOnPage.bind(null, !onPage)}>
            <Submit className="link text-xs">{onPage ? "Take off client page" : "Show on client page"}</Submit>
          </form>
        )}
        {draft && <p className="text-xs text-muted">Drafts are only visible to you.</p>}
      </div>
      <div className="space-y-1.5">
        <p className="font-semibold">Email</p>
        {!emailReady ? (
          <p className="text-muted">Email isn&apos;t switched on yet. Copy the link instead for now.</p>
        ) : emailOff ? (
          <p className="text-muted">
            Emailing clients is off in{" "}
            <Link href="/app/settings?tab=connections" className="link">
              Account → Connections
            </Link>
            .
          </p>
        ) : !clientEmail ? (
          <p className="text-muted">Add {clientName}&apos;s email in their Details to email it.</p>
        ) : (
          <form action={email}>
            <Submit className={emailedAt ? "btn-quiet py-1" : "btn py-1"} pendingText="Sending…">
              {emailedAt ? "Email again" : `Email to ${clientEmail}`}
            </Submit>
          </form>
        )}
        {state?.ok && <p className="text-good">Sent to {clientEmail}.</p>}
        {state?.error && <p className="text-bad">{state.error}</p>}
        {emailedAt && !state?.ok && <p className="text-xs text-muted">Last emailed {when(emailedAt)}</p>}
      </div>
      <div className="space-y-1.5">
        <p className="font-semibold">Private link</p>
        <div className="flex gap-1.5">
          <input readOnly value={link} className="input min-w-0 font-mono text-xs" aria-label={`Private link to this ${kind}`} />
          <CopyButton text={link} />
        </div>
        <p className={`text-xs ${viewCount ? "text-good" : "text-muted"}`}>
          {viewCount ? `Opened ${viewCount}× · last ${when(viewedAt!)}` : `Opens this ${kind} without a PIN. Not opened yet.`}
        </p>
      </div>
    </section>
  );
}

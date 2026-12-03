"use client";

import { useRef, useState, useTransition } from "react";
import { addProof, setReceipt, storageAllowance } from "@/app/app/actions";
import { createClient } from "@/lib/supabase/client";

const MAX_MB = 25;

/** Uploads straight from the browser to the user's own folder in storage (no server size limits). */
async function upload(userId: string, folder: "proofs" | "receipts", file: File) {
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`Files up to ${MAX_MB} MB`);
  const { used, limit } = await storageAllowance();
  if (used + file.size > limit) throw new Error(`Your plan's storage is full (${Math.round(limit / 1024 ** 2)} MB). Upgrade in Account → Plan & billing, or delete old files.`);
  const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").slice(-60);
  const path = `${userId}/${folder}/${crypto.randomUUID()}-${safe}`;
  const { error } = await createClient().storage.from("files").upload(path, file, { contentType: file.type || undefined });
  if (error) throw new Error(error.message);
  return path;
}

/** A new version to approve: a design (Figma, image, PDF), a website (staging or live link) or a document. */
const KINDS = [
  ["design", "Design"],
  ["website", "Website"],
  ["document", "Document / other"],
] as const;
const KIND_HINT = {
  design: { title: "What is it? e.g. Logo routes", url: "Figma or other link (https://…)", note: "Note for the client (optional)" },
  website: { title: "What to check, e.g. Home and About pages", url: "Staging or live page (https://…)", note: "What changed / what to look at" },
  document: { title: "What is it? e.g. Brand guidelines", url: "Link (Google Doc, Dropbox…) or add a file", note: "Note for the client (optional)" },
};

export function ProofForm({ projectId, userId }: { projectId: string; userId: string }) {
  const [error, setError] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("design");
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      className="space-y-2"
      action={(fd) =>
        start(async () => {
          setError("");
          try {
            const file = fd.get("file");
            if (!String(fd.get("url") ?? "").trim() && !(file instanceof File && file.size > 0)) {
              setError(kind === "website" ? "Add the link to the page to check" : "Add a link or a file for the client to look at");
              return;
            }
            if (file instanceof File && file.size > 0) {
              fd.set("file_path", await upload(userId, "proofs", file));
              fd.set("file_type", file.type);
            }
            fd.delete("file");
            const result = await addProof(fd);
            if (result?.error) return setError(result.error);
            form.current?.reset();
          } catch (e) {
            setError(e instanceof Error && !/Minified React error|Server Components render/.test(e.message) ? e.message : "That didn't send. Check your connection and try again.");
          }
        })
      }
    >
      <input type="hidden" name="project_id" value={projectId} />
      <div className="flex flex-wrap gap-2">
        <nav className="seg" aria-label="What is it?">
          {KINDS.map(([k, label]) => (
            <button key={k} type="button" onClick={() => setKind(k)} aria-current={kind === k ? "true" : undefined}>
              {label}
            </button>
          ))}
        </nav>
        <input type="hidden" name="kind" value={kind} />
      </div>
      <div className="flex flex-wrap gap-2">
        <input name="title" className="input min-w-36 flex-1" placeholder={KIND_HINT[kind].title} aria-label="What is it?" />
        <input name="url" type="url" required={kind === "website"} className="input min-w-48 flex-[2]" placeholder={KIND_HINT[kind].url} aria-label="Link" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {kind !== "website" && (
          <label className="text-xs text-muted">
            or a file{" "}
            <input name="file" type="file" accept="image/*,application/pdf" className="text-xs file:mr-2 file:rounded file:border file:border-edge file:bg-white file:px-2 file:py-0.5" />
          </label>
        )}
        <input name="note" className="input min-w-40 flex-1 py-1" placeholder={KIND_HINT[kind].note} aria-label="Note" />
        <button className="btn py-1" disabled={pending}>
          {pending ? "Sending…" : "Send for approval"}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-bad">
          {error}
        </p>
      )}
    </form>
  );
}

/** A receipt on a money line: 📎 opens it; "+ receipt" uploads one (a photo works on phones). */
export function ReceiptButton({ transactionId, userId, path }: { transactionId: string; userId: string; path: string | null }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  return (
    <span className="inline-flex items-center gap-1 text-xs">
      {path && (
        <a href={`/app/files?path=${encodeURIComponent(path)}`} target="_blank" rel="noreferrer" title="Open receipt" className="text-brand hover:underline">
          📎 receipt
        </a>
      )}
      <button type="button" disabled={pending} onClick={() => input.current?.click()} className="text-muted hover:text-ink" title={error || (path ? "Replace receipt" : "Add a receipt")}>
        {pending ? "…" : path ? "↻" : "+ receipt"}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*,application/pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          start(async () => {
            try {
              await setReceipt(transactionId, await upload(userId, "receipts", file));
            } catch (err) {
              setError(err instanceof Error ? err.message : "Upload failed");
            }
          });
        }}
      />
    </span>
  );
}

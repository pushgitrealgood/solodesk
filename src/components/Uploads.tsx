"use client";

import { useRef, useState, useTransition } from "react";
import { addProof, setReceipt } from "@/app/app/actions";
import { createClient } from "@/lib/supabase/client";

const MAX_MB = 25;

/** Uploads straight from the browser to the user's own folder in storage (no server size limits). */
async function upload(userId: string, folder: "proofs" | "receipts", file: File) {
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`Files up to ${MAX_MB} MB`);
  const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").slice(-60);
  const path = `${userId}/${folder}/${crypto.randomUUID()}-${safe}`;
  const { error } = await createClient().storage.from("files").upload(path, file, { contentType: file.type || undefined });
  if (error) throw new Error(error.message);
  return path;
}

/** New proof version: a Figma (or any https) link, or a PDF / image. */
export function ProofForm({ projectId, userId }: { projectId: string; userId: string }) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      className="space-y-2 rounded-md border border-dashed border-edge bg-paper p-3"
      action={(fd) =>
        start(async () => {
          setError("");
          try {
            const file = fd.get("file");
            if (file instanceof File && file.size > 0) {
              fd.set("file_path", await upload(userId, "proofs", file));
              fd.set("file_type", file.type);
            }
            fd.delete("file");
            await addProof(fd);
            form.current?.reset();
          } catch (e) {
            setError(e instanceof Error ? e.message : "That didn't work");
          }
        })
      }
    >
      <input type="hidden" name="project_id" value={projectId} />
      <div className="flex flex-wrap gap-2">
        <input name="title" className="input min-w-36 flex-1" placeholder="What is it? e.g. Logo routes" aria-label="Proof title" />
        <input name="url" type="url" className="input min-w-48 flex-[2]" placeholder="Figma or other link (https://…)" aria-label="Link" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-xs text-muted">
          or a file{" "}
          <input name="file" type="file" accept="image/*,application/pdf" className="text-xs file:mr-2 file:rounded file:border file:border-edge file:bg-white file:px-2 file:py-0.5" />
        </label>
        <input name="note" className="input min-w-40 flex-1 py-1" placeholder="Note for the client (optional)" aria-label="Note" />
        <button className="btn py-1" disabled={pending}>
          {pending ? "Adding…" : "Send for approval"}
        </button>
      </div>
      {error && <p className="text-xs text-bad">{error}</p>}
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

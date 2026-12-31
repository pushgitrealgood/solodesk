"use client";

import { useEffect, useState, useTransition } from "react";
import { importToolInvoice } from "@/app/app/import-actions";
import { track } from "@/components/Analytics";
import { DRAFT_KEY, draftHasContent, draftTotal, HANDOFF_KEY, type InvoiceDraft } from "@/lib/invoice-draft";
import { money } from "@/lib/format";

/**
 * In the app: if they came from the free invoice generator wanting DeskPop to send or track the invoice they made,
 * offer to bring it in. Only shows after that choice (HANDOFF_KEY), so someone who just used the tool isn't nagged.
 */
export function ToolInvoiceImport() {
  const [draft, setDraft] = useState<InvoiceDraft | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  useEffect(() => {
    try {
      if (!localStorage.getItem(HANDOFF_KEY)) return;
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null") as InvoiceDraft | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the browser's saved invoice after the first render
      if (d && Array.isArray(d.items) && draftHasContent(d)) setDraft(d);
      else localStorage.removeItem(HANDOFF_KEY);
    } catch {}
  }, []);
  if (!draft) return null;

  const dismiss = () => {
    localStorage.removeItem(HANDOFF_KEY);
    setDraft(null);
  };
  const bring = () =>
    start(async () => {
      setError("");
      try {
        localStorage.removeItem(HANDOFF_KEY);
        track("invoice_imported");
        await importToolInvoice(JSON.stringify(draft));
      } catch (e) {
        // redirect() throws to navigate: let that through
        if (e && typeof e === "object" && "digest" in e && String((e as { digest: string }).digest).startsWith("NEXT_REDIRECT")) throw e;
        localStorage.setItem(HANDOFF_KEY, "1");
        setError(e instanceof Error ? e.message : "That didn't work – try again");
      }
    });

  return (
    <div className="no-print mb-6 rounded-md border border-brand/30 bg-brand/5 p-4">
      <p className="font-semibold">Bring in the invoice you made?</p>
      <p className="mt-1 text-sm text-muted">
        {draft.number || "Your invoice"}
        {draft.toName ? ` for ${draft.toName}` : ""}, {money(draftTotal(draft))}. We&apos;ll add the client, your details and payment info, and your next invoice number carries on from it.
      </p>
      {error && <p className="mt-2 text-sm text-bad">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={bring} disabled={pending}>
          {pending ? "Bringing it in…" : "Bring it in"}
        </button>
        <button type="button" className="btn-quiet" onClick={dismiss} disabled={pending}>
          No thanks
        </button>
      </div>
    </div>
  );
}

"use client";

import { useActionState, useState } from "react";
import { respondByLink, type RespondState } from "./actions";

/** Accept / Decline, then a confirm step that asks for the client-page PIN (when they have one). */
export function Respond({ token, defaultName, needsPin, business }: { token: string; defaultName: string; needsPin: boolean; business: string }) {
  const [decision, setDecision] = useState<"accepted" | "declined" | null>(null);
  const [state, action, pending] = useActionState<RespondState, FormData>(respondByLink.bind(null, token), null);
  const accepting = decision === "accepted";

  return (
    <form action={action} className="no-print space-y-3 rounded-md border border-line bg-paper p-4">
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-48 flex-1">
          <span className="label">Your name</span>
          <input name="name" className="input" defaultValue={defaultName} autoComplete="name" />
        </label>
        {!decision && (
          <>
            <button type="button" className="btn" onClick={() => setDecision("accepted")}>
              Accept quote
            </button>
            <button type="button" className="btn-quiet" onClick={() => setDecision("declined")}>
              Decline
            </button>
          </>
        )}
      </div>
      {decision && (
        <div className="space-y-2 border-t border-line pt-3">
          <input type="hidden" name="decision" value={decision} />
          <p className="text-sm font-medium">{accepting ? "Confirm you're accepting this quote" : "Confirm you're declining this quote"}</p>
          <div className="flex flex-wrap items-end gap-2">
            {needsPin && (
              <label>
                <span className="label">Your client page PIN</span>
                <input name="pin" inputMode="numeric" autoComplete="off" pattern="\d{4,8}" required autoFocus className="input w-32 tracking-widest" />
              </label>
            )}
            <button className={accepting ? "btn" : "btn-quiet"} disabled={pending}>
              {pending ? "Confirming…" : accepting ? "Confirm and accept" : "Confirm and decline"}
            </button>
            <button type="button" className="btn-danger" onClick={() => setDecision(null)} disabled={pending}>
              Back
            </button>
          </div>
          {state?.error && <p className="text-sm text-bad">{state.error}</p>}
          {needsPin && <p className="text-xs text-muted">The same PIN you use for your client page. Don&apos;t have it? Ask {business}.</p>}
        </div>
      )}
    </form>
  );
}

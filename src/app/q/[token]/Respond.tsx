"use client";

import { useActionState, useState } from "react";
import { respondByLink, type RespondState } from "./actions";

type Decision = "accepted" | "declined";

/**
 * Accept / Decline, then a confirm step that asks for the client-page PIN (when they have one). The buttons are links
 * (?respond=accepted), so on a slow phone a tap before the JavaScript has loaded still opens the confirm step.
 */
export function Respond({ token, defaultName, needsPin, business, initial }: { token: string; defaultName: string; needsPin: boolean; business: string; initial: Decision | null }) {
  const [decision, setDecision] = useState<Decision | null>(initial);
  const pick = (d: Decision | null) => (e: React.MouseEvent) => {
    e.preventDefault();
    setDecision(d);
    history.replaceState(null, "", d ? `?respond=${d}` : location.pathname);
  };
  // React clears a form after every submit, so the fields are kept in state: a dropped connection keeps what was typed
  // (name and PIN) for "try again"; only a PIN the server rejected is cleared
  const [name, setName] = useState(defaultName);
  const [pin, setPin] = useState("");
  // a dropped connection keeps the form and says so, instead of replacing the page
  const [state, action, pending] = useActionState<RespondState, FormData>(async (prev, fd) => {
    try {
      const result = await respondByLink(token, prev, fd);
      if (result?.error && /PIN/i.test(result.error)) setPin("");
      return result;
    } catch {
      return { error: navigator.onLine ? "That didn't go through. Please try again." : "You're offline. Check your connection and try again." };
    }
  }, null);
  const accepting = decision === "accepted";

  return (
    <form id="respond" action={action} className="no-print space-y-3 rounded-md border border-line bg-paper p-4">
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-48 flex-1">
          <span className="label">Your name</span>
          <input name="name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </label>
        {!decision && (
          <>
            <a href="?respond=accepted#respond" role="button" className="btn" onClick={pick("accepted")}>
              Accept quote
            </a>
            <a href="?respond=declined#respond" role="button" className="btn-quiet" onClick={pick("declined")}>
              Decline
            </a>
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
                <input
                  name="pin"
                  inputMode="numeric"
                  autoComplete="off"
                  pattern="\d{4,8}"
                  required
                  autoFocus
                  className="input w-32 tracking-widest"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                />
              </label>
            )}
            <button className={accepting ? "btn" : "btn-quiet"} disabled={pending}>
              {pending ? "Confirming…" : accepting ? "Confirm and accept" : "Confirm and decline"}
            </button>
            <a href="?#respond" role="button" className="btn-danger" onClick={pick(null)} aria-disabled={pending}>
              Back
            </a>
          </div>
          {state?.error && (
            <p role="alert" className="text-sm text-bad">
              {state.error}
            </p>
          )}
          {needsPin && <p className="text-xs text-muted">The same PIN you use for your client page. Don&apos;t have it? Ask {business}.</p>}
        </div>
      )}
    </form>
  );
}

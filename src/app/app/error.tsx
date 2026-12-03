"use client";

import { useEffect } from "react";

/**
 * When something in the app fails (a save the server refused, or the connection dropped), say so in plain words and
 * offer to try again, instead of replacing the page with a bare error. Production hides the server's own message.
 */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  return (
    <div role="alert" className="mx-auto max-w-md space-y-3 py-16 text-center">
      <h1 className="h2">{offline ? "You're offline" : "That didn't work"}</h1>
      <p className="text-sm text-muted">
        {offline
          ? "Check your connection, then try again. Nothing you typed was saved."
          : "Something you entered may be missing or in the wrong format, or the connection dropped. Check it and try again."}
      </p>
      <div className="flex justify-center gap-2">
        <button type="button" className="btn" onClick={() => reset()}>
          Try again
        </button>
        <a href="/app" className="btn-quiet">
          Home
        </a>
      </div>
      {error.digest && <p className="text-xs text-muted">Reference {error.digest}</p>}
    </div>
  );
}

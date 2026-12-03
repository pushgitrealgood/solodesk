"use client";

import { useActionState } from "react";
import { sendLink, signInWithGoogle, type LoginState } from "./actions";
import { Submit } from "@/components/ui";

export function LoginForm({ linkError, googleError, google, via, invitedBy }: { linkError: boolean; googleError?: boolean; google?: boolean; via?: string; invitedBy?: string }) {
  const [state, action] = useActionState<LoginState | null, FormData>(sendLink, null);
  if (state?.sent) {
    return (
      <div className="space-y-2 text-center">
        <p className="text-lg font-semibold">Check your inbox</p>
        <p className="text-sm text-muted">
          We sent a sign-in link to <strong className="text-ink">{state.sent}</strong>. Open it on this device.
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {via && (
        <p className="rounded-md bg-good-soft px-3 py-2 text-sm text-good">
          {invitedBy ? `${invitedBy} invited you. ` : "You've been invited. "}Your first paid month is free if you upgrade.
        </p>
      )}
      {google && (
        <>
          <form action={signInWithGoogle}>
            {via && <input type="hidden" name="via" value={via} />}
            <Submit className="btn-quiet flex w-full items-center justify-center gap-2 py-2" pendingText="Opening Google…">
              <GoogleMark /> Continue with Google
            </Submit>
          </form>
          {googleError && <p className="text-sm text-bad">Google sign-in didn&apos;t finish. Try again, or use your email below.</p>}
          <p className="flex items-center gap-3 text-xs text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or</p>
        </>
      )}
    <form action={action} className="space-y-4">
      {via && <input type="hidden" name="via" value={via} />}
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" placeholder="you@example.com" />
      </div>
      {(state?.error || linkError) && <p className="text-sm text-bad">{state?.error ?? "That link has expired or was already used. Send a new one."}</p>}
      <Submit className="btn w-full" pendingText="Sending…">
        Email me a sign-in link
      </Submit>
      <p className="text-center text-xs text-muted">
        New here? Signing in creates your account, and you agree to our{" "}
        <a href="/terms" className="underline hover:text-ink">
          terms
        </a>{" "}
        and{" "}
        <a href="/privacy" className="underline hover:text-ink">
          privacy policy
        </a>
        .
      </p>
    </form>
    </div>
  );
}

/** Google's "G", in its own colours (their sign-in button guidelines). */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-4" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.3 5.7c4.3-4 7-9.9 7-17.2z" />
      <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.7c-2.2 1.5-5 2.3-8.6 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}

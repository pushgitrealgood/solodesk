"use client";

import { useActionState, useState } from "react";
import { sendLink, signInWithGoogle, type LoginState } from "./actions";
import { Submit } from "@/components/ui";
import { GoogleMark } from "@/components/GoogleStart";
import { Turnstile } from "@/components/Turnstile";

export function LoginForm({ linkError, googleError, google, via, invitedBy }: { linkError: boolean; googleError?: boolean; google?: boolean; via?: string; invitedBy?: string }) {
  const [state, action] = useActionState<LoginState | null, FormData>(sendLink, null);
  const [captcha, setCaptcha] = useState("");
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
      <input type="hidden" name="captchaToken" value={captcha} />
      <Turnstile onToken={setCaptcha} resetKey={state} />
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

"use client";

import { useActionState } from "react";
import { sendLink, type LoginState } from "./actions";
import { Submit } from "@/components/ui";

export function LoginForm({ linkError }: { linkError: boolean }) {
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
    <form action={action} className="space-y-4">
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
        New here? The same link creates your account, and you agree to our{" "}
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
  );
}

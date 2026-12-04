"use client";

import { signInWithGoogle } from "@/app/login/actions";
import { Submit } from "@/components/ui";

/**
 * "Continue with Google" straight from a public page (no stop at /login). Takes an invite / partner code (?via=)
 * from the address as it's pressed, so the page itself can stay static.
 */
export function GoogleStart({ className = "btn-quiet" }: { className?: string }) {
  return (
    <form
      action={signInWithGoogle}
      onSubmit={(e) => {
        const via = new URLSearchParams(location.search).get("via");
        const input = e.currentTarget.elements.namedItem("via") as HTMLInputElement | null;
        if (input) input.value = via ?? "";
      }}
    >
      <input type="hidden" name="via" defaultValue="" />
      <Submit className={`${className} inline-flex items-center gap-2`} pendingText="Opening Google…">
        <GoogleMark /> Continue with Google
      </Submit>
    </form>
  );
}

/** Google's "G", in its own colours (their sign-in button guidelines). */
export function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-4" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.3 5.7c4.3-4 7-9.9 7-17.2z" />
      <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.7c-2.2 1.5-5 2.3-8.6 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}

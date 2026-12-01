"use client";

import { useActionState } from "react";
import { Submit } from "@/components/ui";
import { unlock, type UnlockState } from "./actions";

export function PinForm({ portalKey }: { portalKey: string }) {
  const [state, action] = useActionState<UnlockState | null, FormData>(unlock, null);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="key" value={portalKey} />
      <label className="label" htmlFor="pin">
        PIN
      </label>
      <input id="pin" name="pin" inputMode="numeric" autoComplete="one-time-code" pattern="\d{4,8}" required autoFocus className="input text-center text-2xl tracking-[0.5em]" />
      {state?.error && <p className="text-sm text-bad">{state.error}</p>}
      <Submit className="btn w-full" pendingText="Checking…">
        Open
      </Submit>
    </form>
  );
}

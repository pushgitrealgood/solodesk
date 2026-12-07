"use client";

import { useActionState, useOptimistic, useTransition, type ReactNode } from "react";
import { setChaserDays, setEmailSwitch } from "@/app/app/actions";

/** An on/off switch that saves as soon as it's flipped. */
export function Switch({ name, on, disabled, label, children }: { name: "email_on" | "email_chasers" | "tips_email"; on: boolean; disabled?: boolean; label: string; children?: ReactNode }) {
  const [pending, start] = useTransition();
  const [value, setValue] = useOptimistic(on);
  const flip = () =>
    start(async () => {
      setValue(!value);
      await setEmailSwitch(name, !value);
    });
  return (
    <div className={`flex items-start gap-3 text-sm ${disabled ? "opacity-50" : ""}`}>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        aria-label={label}
        disabled={disabled || pending}
        onClick={flip}
        className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${value ? "bg-good" : "bg-edge"} ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
      >
        <span className={`inline-block size-4 rounded-full bg-white shadow transition-transform ${value ? "translate-x-[18px]" : "translate-x-0.5"}`} />
      </button>
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          {label} <span className={`ml-1 text-xs font-normal ${value ? "text-good" : "text-muted"}`}>{value ? "On" : "Off"}</span>
        </p>
        {children}
      </div>
    </div>
  );
}

/** Which days after the due date reminders go out (comma-separated, saved with the button). */
export function ChaserDays({ days, disabled }: { days: number[]; disabled?: boolean }) {
  const [state, action, pending] = useActionState(setChaserDays, {});
  return (
    <form action={action} className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
      <label htmlFor="chaser_days">Send them</label>
      <input id="chaser_days" name="days" defaultValue={days.join(", ")} disabled={disabled} className="input w-28 py-1 text-xs" />
      <span>days after the due date</span>
      <button className="btn-quiet py-1 text-xs" disabled={disabled || pending}>
        {pending ? "Saving…" : "Save"}
      </button>
      {state.ok && <span className="text-good">Saved</span>}
      {state.error && <span className="w-full text-bad">{state.error}</span>}
    </form>
  );
}

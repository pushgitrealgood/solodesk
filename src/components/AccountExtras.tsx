"use client";

import { useTransition } from "react";
import { setChasers } from "@/app/app/actions";

/** Overdue reminders on / off (saves straight away). */
export function ChasersToggle({ on, disabled }: { on: boolean; disabled: boolean }) {
  const [pending, start] = useTransition();
  return (
    <label className={`flex items-start gap-2 text-sm ${disabled ? "opacity-50" : ""}`}>
      <input type="checkbox" defaultChecked={on} disabled={disabled || pending} onChange={(e) => start(() => setChasers(e.target.checked))} className="mt-0.5 accent-brand" />
      <span>
        Email polite reminders for overdue invoices
        <span className="block text-xs text-muted">1, 7 and 14 days after the due date, each with the invoice link. Stops when it&apos;s marked paid.</span>
      </span>
    </label>
  );
}

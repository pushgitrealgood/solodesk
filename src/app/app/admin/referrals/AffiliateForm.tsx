"use client";

import { useActionState } from "react";
import { Submit } from "@/components/ui";
import { addAffiliate } from "./actions";

export function AffiliateForm() {
  const [state, action] = useActionState(addAffiliate, {});
  return (
    <form action={action} className="card grid gap-3 p-4 sm:grid-cols-2">
      <label className="block">
        <span className="label">Name</span>
        <input name="name" className="input" required maxLength={100} />
      </label>
      <label className="block">
        <span className="label">Email (for payouts; their own sign-ups don&apos;t count)</span>
        <input name="email" type="email" className="input" maxLength={200} />
      </label>
      <label className="block">
        <span className="label">Code (their link: deskpop.co.uk/?via=code)</span>
        <input name="code" className="input font-mono" required pattern="[a-z0-9][a-z0-9\-]{2,31}" placeholder="e.g. janeblogs" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="label">Commission %</span>
          <input name="rate" type="number" min={0} max={100} step="1" defaultValue={30} className="input" />
        </label>
        <label className="block">
          <span className="label">For months</span>
          <input name="months" type="number" min={1} max={120} defaultValue={12} className="input" />
        </label>
      </div>
      <label className="block sm:col-span-2">
        <span className="label">Notes</span>
        <input name="notes" className="input" maxLength={1000} placeholder="Where they'll promote it, how to pay them" />
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Submit pendingText="Adding…">Add affiliate</Submit>
        <span aria-live="polite" className={`text-sm ${state.error ? "text-red-700" : "text-green-700"}`}>
          {state.error ?? state.ok}
        </span>
      </div>
    </form>
  );
}

import Link from "next/link";
import { addLateFee, setRepeat } from "@/app/app/actions";
import { date, money } from "@/lib/format";
import { lateFee } from "@/lib/latefee";
import { nextDate, REPEATS } from "@/lib/recurring";
import type { Invoice } from "@/lib/types";
import { ActionButton, Submit } from "./ui";

/** Under the send panel: make the invoice repeat, and (when overdue) add statutory late-payment interest. */
export function InvoiceExtras({ invoice, copies, today, canRepeat, canLate }: { invoice: Invoice; copies: number; today: string; canRepeat: boolean; canLate: boolean }) {
  const overdue = invoice.status === "sent" && invoice.due_date < today;
  const fee = overdue ? lateFee(Number(invoice.total), invoice.due_date, today) : null;
  const repeating = invoice.repeat !== "none";
  const suggested = nextDate(invoice.issue_date >= today ? invoice.issue_date : today, invoice.repeat === "none" ? "monthly" : invoice.repeat);
  return (
    <section className="no-print grid gap-4 rounded-md border border-line p-4 text-sm md:grid-cols-2">
      <div className="space-y-2">
        <p className="font-semibold">Repeat</p>
        {repeating && (
          <p className="text-good">
            {REPEATS[invoice.repeat as keyof typeof REPEATS]} · next {date(invoice.repeat_next)}
            {invoice.repeat_until && ` · until ${date(invoice.repeat_until)}`}
            {invoice.repeat_email ? " · emailed automatically" : " · as a draft for you to check"}
            {copies > 0 && ` · ${copies} made so far`}
          </p>
        )}
        {invoice.repeat_of && <p className="text-muted">A repeat of an earlier invoice.</p>}
        {!canRepeat ? (
          <p className="text-muted">
            Recurring invoices are on Solo.{" "}
            <Link href="/app/billing?limit=recurring" className="link">
              Upgrade
            </Link>
          </p>
        ) : (
          <form action={setRepeat} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="id" value={invoice.id} />
            <label>
              <span className="label">How often</span>
              <select name="repeat" defaultValue={invoice.repeat} className="input w-40">
                <option value="none">Don&apos;t repeat</option>
                {Object.entries(REPEATS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">Next one on</span>
              <input name="repeat_next" type="date" defaultValue={invoice.repeat_next ?? suggested} className="input w-40" />
            </label>
            <label>
              <span className="label">Until (optional)</span>
              <input name="repeat_until" type="date" defaultValue={invoice.repeat_until ?? ""} className="input w-40" />
            </label>
            <label className="flex items-center gap-1.5 pb-2">
              <input type="checkbox" name="repeat_email" defaultChecked={invoice.repeat_email} className="accent-brand" /> Email each one automatically
            </label>
            <Submit className="btn-quiet">Save</Submit>
          </form>
        )}
      </div>
      <div className="space-y-2">
        <p className="font-semibold">Late payment</p>
        {invoice.late_fee_added ? (
          <p className="text-muted">Late-payment interest and compensation have been added.</p>
        ) : !overdue || !fee ? (
          <p className="text-muted">If this goes overdue, you can add statutory interest and compensation here (for business clients).</p>
        ) : !canLate ? (
          <p className="text-muted">
            {fee.days} days overdue. Adding late-payment interest is on Solo.{" "}
            <Link href="/app/billing?limit=latefees" className="link">
              Upgrade
            </Link>
          </p>
        ) : (
          <>
            <p className="text-muted">
              {fee.days} days overdue. For business clients you can claim {fee.rate}% a year interest ({money(fee.interest)}) plus {money(fee.fixed)} fixed
              compensation under the Late Payment of Commercial Debts Act.
            </p>
            <ActionButton action={addLateFee.bind(null, invoice.id)} confirmText={`Add ${money(fee.total)} in late-payment interest and compensation?`} className="btn-quiet">
              Add {money(fee.total)} to the invoice
            </ActionButton>
          </>
        )}
      </div>
    </section>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ui";
import { money } from "@/lib/format";
import { isAdmin, type Referrer } from "@/lib/referrals";
import { createAdminClient, requireUser } from "@/lib/supabase/server";
import { markPaid, setActive } from "./actions";
import { AffiliateForm } from "./AffiliateForm";

export const metadata = { title: "Referrals" };

type Earning = { referrer_id: string; kind: string; amount: number; status: string };

/** Admin only (ADMIN_USER_IDS): affiliates, what each is owed, payouts; and how the customer invites are doing. */
export default async function ReferralsAdmin() {
  const { userId } = await requireUser();
  if (!isAdmin(userId)) notFound();
  const db = createAdminClient();
  const [{ data: refs }, { data: earnings }, { data: joined }] = await Promise.all([
    db.from("referrers").select("*").order("created_at", { ascending: false }).returns<Referrer[]>(),
    db.from("referral_earnings").select("referrer_id, kind, amount, status").returns<Earning[]>(),
    db.from("businesses").select("referred_by").not("referred_by", "is", null),
  ]);
  const signups = new Map<string, number>();
  for (const b of joined ?? []) signups.set(b.referred_by as string, (signups.get(b.referred_by as string) ?? 0) + 1);
  const sum = (id: string, status: string) => (earnings ?? []).filter((e) => e.referrer_id === id && e.status === status).reduce((t, e) => t + Number(e.amount), 0);
  const affiliates = (refs ?? []).filter((r) => r.kind === "affiliate");
  const customers = (refs ?? []).filter((r) => r.kind === "customer");
  const freeMonths = (earnings ?? []).filter((e) => e.kind === "free_month");

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="h1">Referrals</h1>
        <Link href="/app/admin/stats" className="text-sm text-muted hover:underline">
          Stats
        </Link>
      </div>
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Affiliates</h2>
        {affiliates.length === 0 ? (
          <p className="text-sm text-muted">None yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted">
                <tr>
                  <th className="py-2 pr-3 font-normal">Affiliate</th>
                  <th className="py-2 pr-3 font-normal">Terms</th>
                  <th className="py-2 pr-3 text-right font-normal">Sign-ups</th>
                  <th className="py-2 pr-3 text-right font-normal">Owed</th>
                  <th className="py-2 pr-3 text-right font-normal">Paid</th>
                  <th className="py-2 pr-3" />
                </tr>
              </thead>
              <tbody>
                {affiliates.map((a) => {
                  const pending = sum(a.id, "pending");
                  const clawback = sum(a.id, "clawback");
                  const due = Math.round((pending - clawback) * 100) / 100;
                  return (
                    <tr key={a.id} className={`border-t border-line ${a.active ? "" : "text-muted"}`}>
                      <td className="py-2 pr-3">
                        <span className="block font-medium">{a.name}</span>
                        <span className="block font-mono text-xs text-muted">?via={a.code}</span>
                        {a.email && <span className="block text-xs text-muted">{a.email}</span>}
                      </td>
                      <td className="py-2 pr-3">
                        {Math.round(Number(a.commission_rate) * 100)}% · {a.commission_months} months
                      </td>
                      <td className="py-2 pr-3 text-right">{signups.get(a.code) ?? 0}</td>
                      <td className="py-2 pr-3 text-right">
                        {money(Math.max(0, due))}
                        {clawback > 0 && <span className="block text-xs text-muted">{due >= 0 ? `after ${money(clawback)} refunded` : `${money(-due)} refunded, to come off the next payout`}</span>}
                      </td>
                      <td className="py-2 pr-3 text-right">{money(sum(a.id, "paid"))}</td>
                      <td className="py-2 text-right whitespace-nowrap">
                        {due > 0 && (
                          <ActionButton action={markPaid.bind(null, a.id)} className="btn-quiet px-2 py-1" confirmText={`Mark ${money(due)} as paid to ${a.name}?`}>
                            Mark paid
                          </ActionButton>
                        )}{" "}
                        <ActionButton action={setActive.bind(null, a.id, !a.active)} className="btn-quiet px-2 py-1">
                          {a.active ? "Pause" : "Resume"}
                        </ActionButton>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <AffiliateForm />
      </section>
      <section className="space-y-1 text-sm">
        <h2 className="text-base font-semibold">Customer invites</h2>
        <p className="text-muted">
          {customers.length} invite links made · {customers.reduce((t, c) => t + (signups.get(c.code) ?? 0), 0)} sign-ups · {freeMonths.filter((e) => e.status === "applied").length} free months given ·{" "}
          {freeMonths.filter((e) => e.status === "pending").length} waiting (inviter not subscribed yet)
        </p>
      </section>
    </div>
  );
}

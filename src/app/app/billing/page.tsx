import { AccountTabs } from "@/components/AccountTabs";
import { Submit } from "@/components/ui";
import { date } from "@/lib/format";
import { currentPlan, PLANS, priceEnv, TRIAL_DAYS, type PlanId } from "@/lib/plans";
import { requireUser } from "@/lib/supabase/server";
import { storageAllowance } from "../actions";
import { openBillingPortal, startCheckout } from "../billing-actions";

const fmtBytes = (n: number) => (n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(1)} GB` : n >= 1024 ** 2 ? `${Math.round(n / 1024 ** 2)} MB` : `${Math.max(0, Math.round(n / 1024))} KB`);

export const metadata = { title: "Plan & billing" };

const LIMIT_NOTE: Record<string, string> = {
  clients: "The Free plan is for up to 3 active clients. Upgrade to add more (or mark an old client as Past).",
  portal: "On Free, one client can have a client page. Upgrade to give every client theirs.",
  email: "Emailing invoices, quotes and approvals is on the Solo plan.",
  calendar: "The calendar feed is on the Solo plan.",
  export: "Export for your accountant is on the Solo plan.",
  payments: "Card payments are on the Pro plan.",
  recurring: "Recurring invoices are on the Solo plan.",
  latefees: "Adding late-payment interest is on the Solo plan.",
  whitelabel: "Your own email and client-page addresses are on the Pro plan.",
  storage: "You've used your plan's storage. Upgrade for more space, or delete old files.",
};

export default async function BillingPage({ searchParams }: PageProps<"/app/billing">) {
  const { supabase, userId } = await requireUser();
  const sp = await searchParams;
  const { data: biz } = await supabase.from("businesses").select("plan, plan_status, plan_renews_at, stripe_customer_id, stripe_subscription_id").eq("owner_id", userId).maybeSingle();
  const plan = currentPlan(biz);
  const live = !!process.env.STRIPE_SECRET_KEY;
  const limit = typeof sp.limit === "string" ? LIMIT_NOTE[sp.limit] : null;
  const storage = await storageAllowance();

  return (
    <div className="max-w-5xl space-y-6">
      <AccountTabs current="plan" />
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <p className="text-sm text-muted">
            You&apos;re on <strong className="font-semibold text-ink">{PLANS[plan].name}</strong>
            {biz?.plan_status === "trialing" && biz.plan_renews_at && ` · free trial until ${date(biz.plan_renews_at)}`}
            {biz?.plan_status === "active" && plan !== "free" && biz.plan_renews_at && ` · renews ${date(biz.plan_renews_at)}`}
            {biz?.plan_status === "past_due" && " · payment failed, please update your card"}
          </p>
        </div>
        {biz?.stripe_customer_id && live && (
          <form action={openBillingPortal}>
            <Submit className="btn-quiet">Manage billing</Submit>
          </form>
        )}
      </div>
      {limit && <p className="rounded-md border border-brand/30 bg-brand-soft px-4 py-2.5 text-sm">{limit}</p>}
      {sp.done && <p className="rounded-md bg-good-soft px-4 py-2.5 text-sm text-good">Thank you! Your plan updates in a moment.</p>}
      {sp.error && <p className="rounded-md bg-bad-soft px-4 py-2.5 text-sm text-bad">Upgrading isn&apos;t available just yet.</p>}

      <div className="grid gap-4 md:grid-cols-3">
        {(Object.keys(PLANS) as PlanId[]).map((id) => {
          const p = PLANS[id];
          const isCurrent = id === plan;
          return (
            <section key={id} className={`flex flex-col rounded-md border p-5 ${id === "solo" ? "border-brand/50 shadow-[0_0_0_1px_var(--color-brand)]" : "border-line"}`}>
              <div className="flex items-baseline justify-between">
                <h2 className="text-lg font-semibold">{p.name}</h2>
                {id === "solo" && <span className="pill bg-brand-soft text-brand">Most popular</span>}
              </div>
              <p className="text-sm text-muted">{p.blurb}</p>
              <p className="mt-3">
                <span className="text-3xl font-semibold tracking-tight">£{p.monthly}</span>
                <span className="text-sm text-muted">{p.monthly ? " a month" : " forever"}</span>
              </p>
              {p.yearly > 0 && <p className="text-xs text-muted">or £{p.yearly} a year (2 months free)</p>}
              <ul className="mt-4 flex-1 space-y-1.5 text-sm">
                {p.points.map((pt) => (
                  <li key={pt} className="flex gap-2">
                    <span className="text-good">✓</span>
                    {pt}
                  </li>
                ))}
              </ul>
              <div className="mt-5 space-y-2">
                {isCurrent ? (
                  <p className="rounded-md bg-paper py-2 text-center text-sm font-medium">Your plan</p>
                ) : id === "free" ? (
                  biz?.stripe_customer_id && live ? (
                    <form action={openBillingPortal}>
                      <Submit className="btn-quiet w-full">Switch to Free</Submit>
                    </form>
                  ) : null
                ) : !live || !priceEnv(id, "monthly") ? (
                  <p className="rounded-md bg-paper py-2 text-center text-sm text-muted">Coming soon</p>
                ) : plan !== "free" && biz?.stripe_customer_id ? (
                  <form action={openBillingPortal}>
                    <Submit className="btn w-full">Switch to {p.name}</Submit>
                  </form>
                ) : (
                  <>
                    <form action={startCheckout.bind(null, id, "monthly")}>
                      <Submit className="btn w-full" pendingText="Opening…">
                        {biz?.stripe_subscription_id ? `Upgrade to ${p.name}` : `Try ${p.name} free for ${TRIAL_DAYS} days`}
                      </Submit>
                    </form>
                    {priceEnv(id, "yearly") && (
                      <form action={startCheckout.bind(null, id, "yearly")}>
                        <Submit className="btn-quiet w-full" pendingText="Opening…">
                          Pay yearly (£{p.yearly})
                        </Submit>
                      </form>
                    )}
                  </>
                )}
              </div>
            </section>
          );
        })}
      </div>
      <div className="max-w-md space-y-1 text-sm">
        <p className="flex justify-between">
          <span className="font-medium">Storage</span>
          <span className="text-muted">
            {fmtBytes(storage.used)} of {fmtBytes(storage.limit)}
          </span>
        </p>
        <div className="h-2 overflow-hidden rounded-full bg-line">
          <div className={`h-full ${storage.used / storage.limit > 0.9 ? "bg-bad" : "bg-go"}`} style={{ width: `${Math.min(100, (storage.used / storage.limit) * 100)}%` }} />
        </div>
        <p className="text-xs text-muted">Approvals, receipts and your logo.</p>
      </div>
      <p className="text-xs text-muted">Prices include no VAT yet. Cancel any time from Manage billing; you keep everything on Free.</p>
    </div>
  );
}

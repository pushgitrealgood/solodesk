import "server-only";
import { randomInt } from "node:crypto";
import { PLANS, type PlanId } from "@/lib/plans";
import { cleanCode } from "@/lib/referral-code";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * Referrals and affiliates.
 *  - Every DeskPop user can share an invite link (deskpop.co.uk/?via=<code>). The friend's first paid month is free, and
 *    once the friend makes a payment the inviter gets a month's credit on their own plan.
 *  - Affiliates (partners added by an admin) earn a share (default 30%) of each payment a referred account makes, for
 *    their first 12 months of payments. Paid out by hand from /app/admin/referrals.
 * The code travels in the link and the sign-in form, never in a cookie, and is saved on the new account once.
 */

export const REFERRAL_COUPON = "deskpop-referral-first-month";
export type Referrer = {
  id: string;
  code: string;
  kind: "customer" | "affiliate";
  owner_id: string | null;
  name: string;
  email: string;
  commission_rate: number;
  commission_months: number;
  active: boolean;
};

export { cleanCode };

/** The inviting customer's business name (or "A friend"), for "… invited you". */
export async function inviterName(ownerId: string | null) {
  if (!ownerId) return "";
  const { data } = await createAdminClient().from("businesses").select("name").eq("owner_id", ownerId).maybeSingle();
  return data?.name || "A friend";
}

export async function referrerByCode(code: string): Promise<Referrer | null> {
  const c = cleanCode(code);
  if (!c) return null;
  const { data } = await createAdminClient().from("referrers").select("*").eq("code", c).eq("active", true).maybeSingle<Referrer>();
  return data;
}

/** Saves the code on a new account (only once, never your own code or an affiliate signing up with their own email). */
export async function attachReferral(userId: string, email: string | undefined, code: unknown) {
  const ref = await referrerByCode(String(code ?? ""));
  if (!ref || ref.owner_id === userId) return;
  if (ref.email && email && ref.email.toLowerCase() === email.toLowerCase()) return;
  const db = createAdminClient();
  const { data: biz } = await db.from("businesses").select("referred_by, stripe_subscription_id").eq("owner_id", userId).maybeSingle();
  if (biz?.referred_by || biz?.stripe_subscription_id) return;
  await db.from("businesses").upsert({ owner_id: userId, referred_by: ref.code, referred_at: new Date().toISOString() }, { onConflict: "owner_id" });
}

// 8 characters with no look-alikes (0/o, 1/l/i): about 850 billion combinations, so codes can't be guessed by trying
// them. Codes made before 12 Dec 2026 have 4 hex characters and keep working.
const CODE_CHARS = "abcdefghjkmnpqrstuvwxyz23456789";
const randomPart = () => Array.from({ length: 8 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join("");

/** Your invite code, made the first time you open the Invite page. */
export async function inviteCode(userId: string, hint: string): Promise<string> {
  const db = createAdminClient();
  const { data } = await db.from("referrers").select("code").eq("owner_id", userId).eq("kind", "customer").maybeSingle();
  if (data?.code) return data.code;
  const base =
    hint
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 20) || "friend";
  for (let i = 0; i < 5; i++) {
    const code = `${base.length >= 3 ? base : `${base}-dp`}-${randomPart()}`;
    const { error } = await db.from("referrers").insert({ code, kind: "customer", owner_id: userId });
    if (!error) return code;
    const { data: again } = await db.from("referrers").select("code").eq("owner_id", userId).eq("kind", "customer").maybeSingle();
    if (again?.code) return again.code;
  }
  throw new Error("Couldn't make an invite code");
}

/** The coupon for a referred account's first paid month (made in Stripe the first time it's needed). */
export async function referralCoupon(): Promise<string> {
  try {
    await stripe(`coupons/${REFERRAL_COUPON}`, {}, { method: "GET" });
  } catch {
    try {
      await stripe("coupons", { id: REFERRAL_COUPON, percent_off: 100, duration: "once", name: "Referral: first month free" });
    } catch {
      // made by a request at the same moment
    }
  }
  return REFERRAL_COUPON;
}

const pounds = (pence: number) => Math.round(pence) / 100;

/** Gives an inviter their free months as credit on their Stripe customer (when they have one; otherwise it waits). */
export async function applyPendingCredits(ownerId: string) {
  const db = createAdminClient();
  const { data: ref } = await db.from("referrers").select("id").eq("owner_id", ownerId).eq("kind", "customer").maybeSingle();
  if (!ref) return;
  const { data: pending } = await db.from("referral_earnings").select("id").eq("referrer_id", ref.id).eq("kind", "free_month").eq("status", "pending");
  if (!pending?.length) return;
  const { data: biz } = await db.from("businesses").select("plan, stripe_customer_id").eq("owner_id", ownerId).maybeSingle();
  if (!biz?.stripe_customer_id) return;
  const plan: PlanId = biz.plan === "pro" ? "pro" : "solo";
  const monthly = PLANS[plan].monthly;
  for (const row of pending) {
    // claim the row first so two webhooks at once can't credit it twice
    const { data: claimed } = await db
      .from("referral_earnings")
      .update({ status: "applied", amount: monthly, settled_at: new Date().toISOString() })
      .eq("id", row.id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();
    if (!claimed) continue;
    try {
      await stripe(`customers/${biz.stripe_customer_id}/balance_transactions`, {
        amount: -Math.round(monthly * 100),
        currency: "gbp",
        description: "A free month for inviting a friend to DeskPop",
        "metadata[referral_earning]": row.id,
      });
    } catch {
      await db.from("referral_earnings").update({ status: "pending", amount: 0, settled_at: null }).eq("id", row.id);
    }
  }
}

type StripeInvoice = { id: string; customer: string; amount_paid: number; subscription?: string | null; charge?: string | null; parent?: { subscription_details?: { subscription?: string } } };

/** A DeskPop subscription invoice was paid: commission for an affiliate, or a free month for an inviting customer. */
export async function rewardPayment(inv: StripeInvoice) {
  if (!inv.amount_paid || inv.amount_paid <= 0) return;
  const db = createAdminClient();
  const { data: biz } = await db.from("businesses").select("owner_id, referred_by").eq("stripe_customer_id", inv.customer).maybeSingle();
  if (!biz?.referred_by) return;
  const { data: ref } = await db.from("referrers").select("*").eq("code", biz.referred_by).maybeSingle<Referrer>();
  if (!ref || ref.owner_id === biz.owner_id) return;

  if (ref.kind === "affiliate") {
    const { data: first } = await db
      .from("referral_earnings")
      .select("created_at")
      .eq("referrer_id", ref.id)
      .eq("referred_owner", biz.owner_id)
      .eq("kind", "commission")
      .order("created_at")
      .limit(1)
      .maybeSingle();
    if (first) {
      const until = new Date(first.created_at);
      until.setMonth(until.getMonth() + ref.commission_months);
      if (new Date() > until) return;
    }
    await db.from("referral_earnings").upsert(
      {
        referrer_id: ref.id,
        referred_owner: biz.owner_id,
        kind: "commission",
        stripe_invoice_id: inv.id,
        stripe_charge_id: inv.charge ?? null,
        amount_paid: pounds(inv.amount_paid),
        amount: Math.round(pounds(inv.amount_paid) * Number(ref.commission_rate) * 100) / 100,
      },
      { onConflict: "stripe_invoice_id", ignoreDuplicates: true },
    );
    return;
  }

  // a customer's invite: one free month for the inviter, the first time the friend pays
  if (!ref.owner_id) return;
  const { count } = await db.from("referral_earnings").select("id", { count: "exact", head: true }).eq("referrer_id", ref.id).eq("referred_owner", biz.owner_id);
  if (count) return;
  const { error } = await db
    .from("referral_earnings")
    .insert({ referrer_id: ref.id, referred_owner: biz.owner_id, kind: "free_month", stripe_invoice_id: inv.id, stripe_charge_id: inv.charge ?? null, amount_paid: pounds(inv.amount_paid) });
  if (!error) await applyPendingCredits(ref.owner_id);
}

/** A refunded payment takes back its commission (already paid out: marked clawback, to come off the next payout). */
export async function reverseForRefund(charge: { id: string; invoice?: string | null; payment_intent?: string | null }) {
  const db = createAdminClient();
  // newer Stripe API versions leave invoice off the charge: find it through the invoice's payments
  let invoice = charge.invoice ?? null;
  if (!invoice && charge.payment_intent) {
    try {
      const found = await stripe<{ data: { invoice: string }[] }>("invoice_payments", { "payment[type]": "payment_intent", "payment[payment_intent]": charge.payment_intent, limit: 1 }, { method: "GET" });
      invoice = found.data[0]?.invoice ?? null;
    } catch {
      // older API version without invoice payments: the charge id is matched below
    }
  }
  for (const [from, to] of [
    ["pending", "reversed"],
    ["paid", "clawback"],
  ] as const) {
    const q = db.from("referral_earnings").update({ status: to }).eq("kind", "commission").eq("status", from);
    await (invoice ? q.eq("stripe_invoice_id", invoice) : q.eq("stripe_charge_id", charge.id));
  }
}

/** Admins (ADMIN_USER_IDS, comma separated Supabase user ids) manage affiliates and payouts. */
export const isAdmin = (userId: string) =>
  (process.env.ADMIN_USER_IDS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .includes(userId);

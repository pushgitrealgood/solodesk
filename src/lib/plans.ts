/**
 * DeskPop's plans: what each one includes and what it costs. Change prices or features here; the Stripe price IDs
 * come from env vars (STRIPE_PRICE_SOLO_MONTHLY, STRIPE_PRICE_SOLO_YEARLY, STRIPE_PRICE_PRO_MONTHLY, STRIPE_PRICE_PRO_YEARLY).
 */
export type PlanId = "free" | "solo" | "pro";
export type Feature = "unlimited_clients" | "client_pages" | "email" | "calendar" | "export" | "recurring" | "late_fees" | "card_payments" | "white_label";

export const PLANS: Record<PlanId, { name: string; monthly: number; yearly: number; blurb: string; features: Feature[]; points: string[] }> = {
  free: {
    name: "Free",
    monthly: 0,
    yearly: 0,
    blurb: "Try it with your first few clients",
    features: [],
    points: ["Up to 3 active clients", "Projects, to-dos, diary and time", "Invoices and quotes (print / PDF, private links)", "Money in and out, Self Assessment or Corporation Tax", "A client page for 1 client", "250 MB for files and receipts"],
  },
  solo: {
    name: "Solo",
    monthly: 9,
    yearly: 90,
    blurb: "Everything a sole trader needs",
    features: ["unlimited_clients", "client_pages", "email", "calendar", "export", "recurring", "late_fees"],
    points: [
      "Unlimited clients and client pages",
      "Approvals with change checklists",
      "Email invoices, quotes and approvals",
      "Recurring invoices and automatic overdue reminders",
      "Late-payment interest in one click",
      "Calendar feed and export for your accountant",
      "5 GB for files and receipts",
    ],
  },
  pro: {
    name: "Pro",
    monthly: 19,
    yearly: 190,
    blurb: "Get paid faster, your brand only",
    features: ["unlimited_clients", "client_pages", "email", "calendar", "export", "recurring", "late_fees", "card_payments", "white_label"],
    points: [
      "Everything in Solo",
      "Card payments: Pay now on invoices, marked paid automatically",
      "Your own email address and client-page address",
      "Your brand colour, no DeskPop branding",
      "50 GB for files and receipts",
      "Priority support",
    ],
  },
};

export const FREE_CLIENT_LIMIT = 3;
/** Storage for approvals, receipts and logos, in bytes. */
export const STORAGE_LIMIT: Record<PlanId, number> = { free: 250 * 1024 ** 2, solo: 5 * 1024 ** 3, pro: 50 * 1024 ** 3 };
export const FREE_PORTAL_LIMIT = 1;
export const TRIAL_DAYS = 14;

/** The plan an account is on now (a lapsed subscription falls back to Free). */
export function currentPlan(b: { plan?: string | null; plan_status?: string | null } | null | undefined): PlanId {
  const plan = (b?.plan ?? "free") as PlanId;
  if (plan === "free" || !PLANS[plan]) return "free";
  return ["active", "trialing", "past_due"].includes(b?.plan_status ?? "active") ? plan : "free";
}

export const can = (b: Parameters<typeof currentPlan>[0], feature: Feature) => PLANS[currentPlan(b)].features.includes(feature);

/** Cheapest plan with a feature, for "Upgrade to …" hints. */
export const planFor = (feature: Feature): PlanId => (PLANS.solo.features.includes(feature) ? "solo" : "pro");

export const priceEnv = (plan: Exclude<PlanId, "free">, interval: "monthly" | "yearly") => process.env[`STRIPE_PRICE_${plan.toUpperCase()}_${interval.toUpperCase()}`];

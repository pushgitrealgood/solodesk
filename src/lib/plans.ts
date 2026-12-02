/**
 * DeskPop's plans: what each one includes and what it costs. Change prices or features here; the Stripe price IDs
 * come from env vars (STRIPE_PRICE_SOLO_MONTHLY, STRIPE_PRICE_SOLO_YEARLY, STRIPE_PRICE_PRO_MONTHLY, STRIPE_PRICE_PRO_YEARLY).
 */
export type PlanId = "free" | "solo" | "pro";
export type Feature = "unlimited_clients" | "client_pages" | "email" | "calendar" | "export" | "recurring" | "late_fees" | "card_payments" | "white_label";

/** A line on a plan card; `more` opens underneath when clicked, to say what it really means. */
export type PlanPoint = { text: string; more?: string };

const PROJECTS_POINT: PlanPoint = {
  text: "Projects, to-dos, diary and time",
  more: "Projects priced fixed, by line item or by the hour, to-dos with due dates, a diary of everything due, and a timer you can invoice from.",
};

export const PLANS: Record<PlanId, { name: string; monthly: number; yearly: number; blurb: string; features: Feature[]; points: PlanPoint[] }> = {
  free: {
    name: "Free",
    monthly: 0,
    yearly: 0,
    blurb: "Try it with your first few clients",
    features: [],
    points: [
      { text: "Up to 3 active clients", more: "Move finished clients to Past to make room. Nothing is deleted." },
      PROJECTS_POINT,
      { text: "Invoices and quotes", more: "Print or save as PDF, or send a private link. Clients accept quotes online, which can create the project and a deposit invoice." },
      { text: "Money in and out, Self Assessment or Corporation Tax", more: "Log spending in one line or import a bank statement, add receipts, and see the tax and NI to put aside, box by box." },
      { text: "A client page for 1 client", more: "A private page, opened with a PIN, where the client follows their projects, approves work and sees invoices." },
      { text: "250 MB for files and receipts" },
    ],
  },
  solo: {
    name: "Solo",
    monthly: 9,
    yearly: 90,
    blurb: "Everything a sole trader needs",
    features: ["unlimited_clients", "client_pages", "email", "calendar", "export", "recurring", "late_fees"],
    points: [
      { text: "Unlimited clients and client pages" },
      PROJECTS_POINT,
      {
        text: "Approvals with change checklists",
        more: "Share a design (Figma, image or PDF), a website or a document. Clients approve it or list changes, which become a checklist you tick off, and every version and reply stays in one conversation.",
      },
      { text: "Email invoices, quotes and approvals", more: "Sent from DeskPop with your business name, with replies going to you. You see when they're opened, and hear if an email bounces." },
      { text: "Recurring invoices and overdue reminders", more: "Retainers invoice themselves weekly, monthly, quarterly or yearly. Turn on reminders and DeskPop can email polite nudges 1, 7 and 14 days after the due date." },
      { text: "Late-payment interest in one click", more: "For business clients: statutory interest (Bank of England base rate + 8%) and the fixed £40, £70 or £100 compensation, worked out for you." },
      { text: "Calendar feed and export for your accountant", more: "Deadlines, to-dos and due invoices in Google, Apple or Outlook calendar. Export a tax year as spreadsheets plus every receipt in one zip." },
      { text: "5 GB for files and receipts" },
    ],
  },
  pro: {
    name: "Pro",
    monthly: 19,
    yearly: 190,
    blurb: "Get paid faster, your brand only",
    features: ["unlimited_clients", "client_pages", "email", "calendar", "export", "recurring", "late_fees", "card_payments", "white_label"],
    points: [
      { text: "Everything in Solo" },
      {
        text: "Card payments on invoices",
        more: "Connect your own Stripe account and invoices get a Pay now button. Money goes straight to you (Stripe's usual fees) and the invoice is marked paid when it arrives.",
      },
      {
        text: "Your own email address",
        more: "Invoices and reminders come from you@yourbusiness.co.uk rather than DeskPop. Add the DNS records we show you once, and it switches on by itself.",
      },
      {
        text: "Your own client-page address",
        more: "Client pages, invoices and quotes live on an address like clients.yourbusiness.co.uk, with a secure certificate set up for you. One DNS record and it's done.",
      },
      { text: "Your brand colour, no DeskPop branding", more: "Client pages, shared invoices and emails use your logo and colour, with no \"via DeskPop\" anywhere." },
      { text: "50 GB for files and receipts" },
      { text: "Priority support", more: "Your emails go to the front of the queue." },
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

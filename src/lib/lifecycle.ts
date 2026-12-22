import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { emailHtml, emailReady, emailText, sendEmail } from "./email";
import { date } from "./format";
import { PLANS, type PlanId } from "./plans";

/**
 * DeskPop's own emails to its users, each sent once (lifecycle_emails):
 *  - welcome: at sign-up (auth callback)
 *  - first_client: 2–7 days in, no clients yet
 *  - first_send: 5–14 days in, a client but no quote or invoice yet
 *  - trial_ending: a trial ending within 3 days (always sent: it's about their bill)
 *  - refer: their first paid invoice
 * The nudges and refer respect the "Tips from DeskPop" switch (businesses.tips_email) and its unsubscribe link.
 * Test addresses and admins are skipped.
 */
export type LifecycleKind = "welcome" | "first_client" | "first_send" | "trial_ending" | "refer";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://deskpop.co.uk").replace(/\/$/, "");
const REPLY_TO = process.env.SUPPORT_EMAIL || "hello@deskpop.co.uk";
const DAY = 86_400_000;

const skip = (email?: string | null, id?: string) =>
  !email ||
  /@example\.(com|test)$|\.test$/i.test(email) ||
  (process.env.ADMIN_USER_IDS ?? "")
    .split(",")
    .map((s) => s.trim())
    .includes(id ?? "");

// unsubscribe links: an HMAC of the user id, so the link works without signing in
const secret = () => createHmac("sha256", "deskpop-unsubscribe").update(process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").digest();
export const unsubscribeToken = (ownerId: string) => createHmac("sha256", secret()).update(ownerId).digest("base64url").slice(0, 32);
export function validUnsubscribe(ownerId: string, token: string) {
  const want = Buffer.from(unsubscribeToken(ownerId));
  const got = Buffer.from(token);
  return want.length === got.length && timingSafeEqual(want, got);
}
const unsubscribeUrl = (ownerId: string) => `${SITE}/unsubscribe?u=${ownerId}&t=${unsubscribeToken(ownerId)}`;

type Content = { subject: string; heading: string; lines: string[]; button: { label: string; href: string }; tips: boolean };

function content(kind: LifecycleKind, extra: { plan?: PlanId; ends?: string } = {}): Content {
  switch (kind) {
    case "welcome":
      return {
        subject: "Welcome to DeskPop",
        heading: "Welcome to DeskPop",
        lines: [
          "Thanks for signing up. DeskPop keeps your clients, quotes, invoices and tax figures in one place.",
          "The quickest way to see it working: add a client, then send them a quote. They accept it online, and DeskPop starts the project and any deposit invoice for you.",
          "If anything's unclear or missing, reply to this email. A real person reads every one.",
        ],
        button: { label: "Add your first client", href: `${SITE}/app/clients/new` },
        tips: false,
      };
    case "first_client":
      return {
        subject: "Add your first client (it takes 2 minutes)",
        heading: "Add your first client",
        lines: [
          "Each client gets one page in DeskPop: their projects, quotes, invoices, files and messages together.",
          "Add someone you're working with now. When you're ready, you can give them a private client page with a PIN, where they can see where things are and approve work.",
        ],
        button: { label: "Add a client", href: `${SITE}/app/clients/new` },
        tips: true,
      };
    case "first_send":
      return {
        subject: "Send your first quote or invoice",
        heading: "Send your first quote or invoice",
        lines: [
          "Quotes go out as a link. Your client reads it on any phone and accepts it online, and DeskPop starts the project and any deposit invoice.",
          "Invoices can be paid by card once you connect Stripe, and DeskPop can send reminders when one is overdue. Each payment goes into your tax figures as you go.",
        ],
        button: { label: "Create a quote", href: `${SITE}/app/quotes` },
        tips: true,
      };
    case "trial_ending": {
      const name = PLANS[extra.plan ?? "solo"]?.name ?? "DeskPop";
      const when = extra.ends ? date(extra.ends) : "in a few days";
      return {
        subject: `Your DeskPop trial ends on ${when}`,
        heading: `Your free trial ends on ${when}`,
        lines: [
          `Your free trial of DeskPop ${name} ends on ${when}. After that your subscription starts automatically, so there's nothing to do if you'd like to carry on.`,
          "If you'd rather not, cancel any time before then in Account → Plan and you won't be charged. Your data stays, on the Free plan.",
        ],
        button: { label: "Manage your plan", href: `${SITE}/app/billing` },
        tips: false,
      };
    }
    case "refer":
      return {
        subject: "You've been paid through DeskPop",
        heading: "Your first invoice has been paid",
        lines: [
          "Nice one: the first invoice you sent from DeskPop has been paid.",
          "Know another freelancer or sole trader who'd find DeskPop useful? Send them your invite link. Their first paid month is free, and you get a free month once they pay.",
        ],
        button: { label: "Get your invite link", href: `${SITE}/app/invite` },
        tips: true,
      };
  }
}

/** Sends one lifecycle email unless it's gone before. Claims the row first, and gives it back if sending fails. */
export async function sendLifecycle(db: SupabaseClient, user: { id: string; email?: string | null }, kind: LifecycleKind, extra: { plan?: PlanId; ends?: string } = {}) {
  if (!emailReady() || skip(user.email, user.id)) return false;
  const c = content(kind, extra);
  if (c.tips) {
    const { data: b } = await db.from("businesses").select("tips_email").eq("owner_id", user.id).maybeSingle();
    if (b && b.tips_email === false) return false;
  }
  const { data: claimed, error } = await db.from("lifecycle_emails").upsert({ owner_id: user.id, kind }, { onConflict: "owner_id,kind", ignoreDuplicates: true }).select("kind");
  if (error || !claimed?.length) return false;
  const unsubscribe = c.tips ? unsubscribeUrl(user.id) : undefined;
  const res = await sendEmail({
    to: user.email!,
    subject: c.subject,
    html: emailHtml({ business: "DeskPop", heading: c.heading, lines: c.lines, button: c.button, brand: false, footer: "DeskPop · simple client and money admin for UK sole traders", unsubscribe }),
    text: emailText(c) + (unsubscribe ? `\n\nStop these tips: ${unsubscribe}` : ""),
    fromName: "DeskPop",
    replyTo: REPLY_TO,
    brand: false,
    headers: unsubscribe ? { "List-Unsubscribe": `<${unsubscribe}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } : undefined,
  });
  if (!res.ok) await db.from("lifecycle_emails").delete().eq("owner_id", user.id).eq("kind", kind);
  return res.ok;
}

/** The daily run: nudges, trial reminders and the first-payment email. `db` is the admin client. */
export async function runLifecycle(db: SupabaseClient) {
  if (!emailReady()) return "email off";
  const now = Date.now();
  const { data: list, error } = await db.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  // the finance apps share sign-in: skip accounts that have only used another app (no "deskpop" row but some other app's)
  const { data: apps } = await db.from("suite_app_users").select("user_id, app");
  const otherOnly = new Set<string>();
  const deskpop = new Set((apps ?? []).filter((a) => a.app === "deskpop").map((a) => a.user_id as string));
  for (const a of apps ?? []) if (!deskpop.has(a.user_id as string)) otherOnly.add(a.user_id as string);
  const users = list.users.filter((u) => !skip(u.email, u.id) && u.email_confirmed_at && !otherOnly.has(u.id));
  const { data: done } = await db.from("lifecycle_emails").select("owner_id, kind");
  const sent = new Set((done ?? []).map((r) => `${r.owner_id}:${r.kind}`));
  const count = async (table: "clients" | "quotes" | "invoices", owner: string, status?: string) => {
    let q = db.from(table).select("id", { count: "exact", head: true }).eq("owner_id", owner);
    if (status) q = q.eq("status", status);
    return (await q).count ?? 0;
  };
  const out: Record<string, number> = {};
  const note = (k: string, ok: boolean) => ok && (out[k] = (out[k] ?? 0) + 1);

  for (const u of users) {
    const age = now - Date.parse(u.created_at);
    if (age >= 2 * DAY && age < 7 * DAY && !sent.has(`${u.id}:first_client`) && (await count("clients", u.id)) === 0) note("first_client", await sendLifecycle(db, u, "first_client"));
    else if (age >= 5 * DAY && age < 14 * DAY && !sent.has(`${u.id}:first_send`) && (await count("clients", u.id)) > 0 && (await count("quotes", u.id)) === 0 && (await count("invoices", u.id)) === 0)
      note("first_send", await sendLifecycle(db, u, "first_send"));
    if (!sent.has(`${u.id}:refer`) && (await count("invoices", u.id, "paid")) > 0) note("refer", await sendLifecycle(db, u, "refer"));
  }

  // trials ending in the next 3 days
  const { data: trials } = await db
    .from("businesses")
    .select("owner_id, plan, plan_renews_at")
    .eq("plan_status", "trialing")
    .gt("plan_renews_at", new Date(now).toISOString())
    .lt("plan_renews_at", new Date(now + 3 * DAY + 6 * 3_600_000).toISOString());
  for (const t of trials ?? []) {
    const u = users.find((x) => x.id === t.owner_id);
    if (u && !sent.has(`${u.id}:trial_ending`)) note("trial_ending", await sendLifecycle(db, u, "trial_ending", { plan: t.plan as PlanId, ends: t.plan_renews_at.slice(0, 10) }));
  }
  return out;
}

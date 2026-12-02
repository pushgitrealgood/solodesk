import "server-only";
import { resolveCname, resolve4 } from "node:dns/promises";
import type { SupabaseClient } from "@supabase/supabase-js";
import { siteUrl } from "./site";

/**
 * White label (Pro): a business's own sending domain (Resend) and client-page address (Netlify domain alias).
 * Fully automatic apart from the DNS records the business adds at their own provider: we register the domain,
 * show the records, check them daily (and on "Check now"), and switch each on once verified.
 * Needs RESEND_ADMIN_KEY (a Resend key allowed to add domains), NETLIFY_AUTH_TOKEN and NETLIFY_SITE_ID.
 */
export const whiteLabelReady = () => !!(process.env.RESEND_ADMIN_KEY && process.env.NETLIFY_AUTH_TOKEN && process.env.NETLIFY_SITE_ID);
/** Client pages point here (CNAME). */
export const PORTAL_TARGET = process.env.NETLIFY_SITE_HOST ?? "getsolodesk.netlify.app";
const NETLIFY_IPS = ["75.2.60.5", "35.157.26.135", "63.176.8.218"];

export const isHost = (h: string) => /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(h);
const clean = (h: string) => h.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/\.$/, "");

async function resend<T = Record<string, unknown>>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(`https://api.resend.com${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.RESEND_ADMIN_KEY}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json().catch(() => ({}))) as T & { message?: string };
  if (!res.ok) throw new Error(json.message ?? `Resend error ${res.status}`);
  return json;
}

async function netlify<T = Record<string, unknown>>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(`https://api.netlify.com/api/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.NETLIFY_AUTH_TOKEN}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json().catch(() => ({}))) as T & { message?: string };
  if (!res.ok) throw new Error(json.message ?? `Netlify error ${res.status}`);
  return json;
}

type Records = { record: string; type: string; name: string; value: string; priority?: number; status: string }[];

// ───────── sending domain ─────────

export async function startSendDomain(db: SupabaseClient, owner: string, input: string, from: string) {
  const domain = clean(input);
  if (!isHost(domain)) throw new Error("Enter a domain like beckymoss.design (or mail.beckymoss.design)");
  if (domain.endsWith("deskpop.co.uk")) throw new Error("Use your own domain");
  const created = await resend<{ id: string; records: Records; status: string }>("/domains", "POST", { name: domain, region: "eu-west-1" });
  await db
    .from("businesses")
    .update({ send_domain: domain, send_domain_id: created.id, send_domain_status: "pending", send_domain_records: created.records, send_from: /^[a-z0-9._-]{1,40}$/.test(from) ? from : "invoices" })
    .eq("owner_id", owner);
}

export async function checkSendDomain(db: SupabaseClient, owner: string, id: string) {
  await resend(`/domains/${id}/verify`, "POST").catch(() => null);
  const d = await resend<{ status: string; records: Records }>(`/domains/${id}`);
  const status = d.status === "verified" ? "verified" : d.status === "failed" ? "failed" : "pending";
  await db.from("businesses").update({ send_domain_status: status, send_domain_records: d.records }).eq("owner_id", owner);
  return status;
}

export async function removeSendDomain(db: SupabaseClient, owner: string, id: string | null) {
  if (id) await resend(`/domains/${id}`, "DELETE").catch(() => null);
  await db.from("businesses").update({ send_domain: null, send_domain_id: null, send_domain_status: "none", send_domain_records: [] }).eq("owner_id", owner);
}

// ───────── client-page address ─────────

async function aliases() {
  const site = await netlify<{ domain_aliases: string[] }>(`/sites/${process.env.NETLIFY_SITE_ID}`);
  return site.domain_aliases ?? [];
}

export async function startPortalDomain(db: SupabaseClient, owner: string, input: string) {
  const host = clean(input);
  if (!isHost(host) || host.split(".").length < 3) throw new Error("Enter an address like clients.beckymoss.design");
  if (host.endsWith("deskpop.co.uk") || host.endsWith("netlify.app")) throw new Error("Use your own domain");
  const list = await aliases();
  if (!list.includes(host)) await netlify(`/sites/${process.env.NETLIFY_SITE_ID}`, "PATCH", { domain_aliases: [...list, host] });
  await db.from("businesses").update({ portal_domain: host, portal_domain_status: "pending" }).eq("owner_id", owner);
}

/** pending → (DNS points at us) certificate → (https works) active */
export async function checkPortalDomain(db: SupabaseClient, owner: string, host: string) {
  const cname = await resolveCname(host).catch(() => [] as string[]);
  const ips = cname.length ? [] : await resolve4(host).catch(() => [] as string[]);
  const pointed = cname.some((c) => c.replace(/\.$/, "") === PORTAL_TARGET || c.replace(/\.$/, "") === "deskpop.co.uk") || ips.some((ip) => NETLIFY_IPS.includes(ip));
  let status = "pending";
  if (pointed) {
    const ok = await fetch(`https://${host}/robots.txt`, { signal: AbortSignal.timeout(8000) }).then((r) => r.ok).catch(() => false);
    if (ok) status = "active";
    else {
      status = "certificate";
      await netlify(`/sites/${process.env.NETLIFY_SITE_ID}/ssl`, "POST").catch(() => null);
    }
  }
  await db.from("businesses").update({ portal_domain_status: status }).eq("owner_id", owner);
  return status;
}

export async function removePortalDomain(db: SupabaseClient, owner: string, host: string | null) {
  if (host) {
    const list = await aliases().catch(() => [] as string[]);
    if (list.includes(host)) await netlify(`/sites/${process.env.NETLIFY_SITE_ID}`, "PATCH", { domain_aliases: list.filter((a) => a !== host) }).catch(() => null);
  }
  await db.from("businesses").update({ portal_domain: null, portal_domain_status: "none" }).eq("owner_id", owner);
}

/** Where a business's client links live: their own address once it's working (and they're on Pro), otherwise DeskPop's. */
export async function baseUrlFor(b: { portal_domain?: string | null; portal_domain_status?: string | null; plan?: string | null; plan_status?: string | null } | null) {
  const { can } = await import("./plans");
  return b?.portal_domain && b.portal_domain_status === "active" && can(b, "white_label") ? `https://${b.portal_domain}` : await siteUrl();
}

/** Daily: re-check every pending address so they switch on by themselves. */
export async function checkPendingDomains(db: SupabaseClient) {
  if (!whiteLabelReady()) return 0;
  const { data } = await db.from("businesses").select("owner_id, send_domain_id, send_domain_status, portal_domain, portal_domain_status").or("send_domain_status.eq.pending,portal_domain_status.in.(pending,certificate)");
  for (const b of data ?? []) {
    if (b.send_domain_status === "pending" && b.send_domain_id) await checkSendDomain(db, b.owner_id, b.send_domain_id).catch(() => null);
    if (b.portal_domain && ["pending", "certificate"].includes(b.portal_domain_status)) await checkPortalDomain(db, b.owner_id, b.portal_domain).catch(() => null);
  }
  return data?.length ?? 0;
}

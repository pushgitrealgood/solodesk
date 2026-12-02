import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { emailHtml, emailText, sendEmail } from "./email";
import { can } from "./plans";
import { date, money } from "./format";
import { baseUrlFor } from "./whitelabel";

type Db = SupabaseClient;
type Result = { ok: true } | { ok: false; error: string };

async function load(db: Db, ownerId: string, clientId: string | null) {
  const [{ data: business }, { data: client }] = await Promise.all([
    db.from("businesses").select("name, your_name, email, logo_url, payment_terms_days, plan, plan_status, email_on, send_domain, send_domain_status, send_from, portal_domain, portal_domain_status").eq("owner_id", ownerId).maybeSingle(),
    clientId ? db.from("clients").select("id, name, contact_name, email, portal_key, pin_hash").eq("id", clientId).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const own = can(business, "white_label") && business?.send_domain_status === "verified" && business.send_domain ? `${business.send_from || "invoices"}@${business.send_domain}` : undefined;
  return { business, client, from: business?.name || business?.your_name || "Your designer", allowed: can(business, "email"),
    off: business?.email_on === false, brand: !can(business, "white_label"), fromAddress: own, base: await baseUrlFor(business) };
}

async function log(db: Db, row: { owner_id: string; kind: string; to_email: string; subject: string; invoice_id?: string; quote_id?: string; proof_id?: string; provider_id?: string; status?: string; error?: string }) {
  await db.from("emails").insert(row);
}

/** Emails an invoice (or, with `chaser`, an overdue reminder) with its private link. */
export async function emailInvoice(db: Db, ownerId: string, invoiceId: string, chaser = 0): Promise<Result> {
  const { data: inv } = await db.from("invoices").select("*").eq("id", invoiceId).eq("owner_id", ownerId).maybeSingle();
  if (!inv) return { ok: false, error: "Invoice not found" };
  const { business, client, from, allowed, off, brand, fromAddress, base } = await load(db, ownerId, inv.client_id);
  if (!allowed) return { ok: false, error: "Emailing is on the Solo plan (Plan & billing)" };
  if (off) return { ok: false, error: "Emailing clients is switched off (Account → Connections)" };
  if (!client?.email) return { ok: false, error: "Add the client's email address first (client Details)" };
  const link = `${base}/i/${inv.share_token}`;
  const hi = `Hi ${client.contact_name || client.name},`;
  const subject = chaser ? `Reminder: invoice ${inv.number} from ${from} was due ${date(inv.due_date)}` : `Invoice ${inv.number} from ${from}`;
  const lines = chaser
    ? [hi, `Just a friendly reminder that invoice ${inv.number} for ${money(inv.total)} was due on ${date(inv.due_date)}.`, "If you've already paid, thank you, and please ignore this."]
    : [hi, `Here's invoice ${inv.number} for ${money(inv.total)}, due ${date(inv.due_date)}.`, "You can view, download or pay it using the button below."];
  const button = { label: chaser ? "View the invoice" : "View invoice", href: link };
  const sent = await sendEmail({ to: client.email, subject, fromName: from, brand, fromAddress, replyTo: business?.email || undefined, html: emailHtml({ business: from, logo: business?.logo_url, heading: subject, lines, button, brand }), text: emailText({ heading: subject, lines, button }) });
  await log(db, { owner_id: ownerId, kind: chaser ? "chaser" : "invoice", to_email: client.email, subject, invoice_id: inv.id, ...(sent.ok ? { provider_id: sent.id } : { status: "failed", error: sent.error }) });
  if (!sent.ok) return sent;
  await db
    .from("invoices")
    .update(chaser ? { chasers_sent: chaser, last_chased_at: new Date().toISOString() } : { emailed_at: new Date().toISOString(), ...(inv.status === "draft" ? { status: "sent" } : {}) })
    .eq("id", inv.id);
  return { ok: true };
}

/** Emails a quote with its private link, where the client can accept or decline. */
export async function emailQuote(db: Db, ownerId: string, quoteId: string): Promise<Result> {
  const { data: q } = await db.from("quotes").select("*").eq("id", quoteId).eq("owner_id", ownerId).maybeSingle();
  if (!q) return { ok: false, error: "Quote not found" };
  const { business, client, from, allowed, off, brand, fromAddress, base } = await load(db, ownerId, q.client_id);
  if (!allowed) return { ok: false, error: "Emailing is on the Solo plan (Plan & billing)" };
  if (off) return { ok: false, error: "Emailing clients is switched off (Account → Connections)" };
  if (!client?.email) return { ok: false, error: "Add the client's email address first (client Details)" };
  const subject = `Quote ${q.number} from ${from}: ${q.title}`;
  const lines = [`Hi ${client.contact_name || client.name},`, `Here's my quote for ${q.title}: ${money(q.total)}.`, "Have a look, and you can accept it online with one click."];
  const button = { label: "View the quote", href: `${base}/q/${q.share_token}` };
  const sent = await sendEmail({ to: client.email, subject, fromName: from, brand, fromAddress, replyTo: business?.email || undefined, html: emailHtml({ business: from, logo: business?.logo_url, heading: subject, lines, button, brand }), text: emailText({ heading: subject, lines, button }) });
  await log(db, { owner_id: ownerId, kind: "quote", to_email: client.email, subject, quote_id: q.id, ...(sent.ok ? { provider_id: sent.id } : { status: "failed", error: sent.error }) });
  if (!sent.ok) return sent;
  await db.from("quotes").update({ emailed_at: new Date().toISOString(), ...(q.status === "draft" ? { status: "sent" } : {}) }).eq("id", q.id);
  return { ok: true };
}

/** Tells the client a new version is ready to approve (on their PIN-protected page). */
export async function emailApproval(db: Db, ownerId: string, proofId: string): Promise<Result> {
  const { data: proof } = await db.from("proofs").select("id, version, title, note, project_id, projects!inner(name, client_id, shared)").eq("id", proofId).eq("owner_id", ownerId).maybeSingle();
  const project = proof?.projects as unknown as { name: string; client_id: string | null; shared: boolean } | undefined;
  if (!proof || !project) return { ok: false, error: "Not found" };
  const { business, client, from, allowed, off, brand, fromAddress, base } = await load(db, ownerId, project.client_id);
  if (!allowed) return { ok: false, error: "Emailing is on the Solo plan (Plan & billing)" };
  if (off) return { ok: false, error: "Emailing clients is switched off (Account → Connections)" };
  if (!client?.email) return { ok: false, error: "Add the client's email address first" };
  if (!client.pin_hash || !project.shared) return { ok: false, error: "Turn on their client page (and share the project) first" };
  const subject = `${from}: ${project.name} v${proof.version} is ready for your approval`;
  const lines = [`Hi ${client.contact_name || client.name},`, `Version ${proof.version}${proof.title ? ` (${proof.title})` : ""} of ${project.name} is ready for you to look at.`, ...(proof.note ? [proof.note] : []), "Open your client page (you'll need your PIN) to approve it or ask for changes."];
  const button = { label: "Review it", href: `${base}/p/${client.portal_key}/proofs/${proof.project_id}` };
  const sent = await sendEmail({ to: client.email, subject, fromName: from, brand, fromAddress, replyTo: business?.email || undefined, html: emailHtml({ business: from, logo: business?.logo_url, heading: subject, lines, button, brand }), text: emailText({ heading: subject, lines, button }) });
  await log(db, { owner_id: ownerId, kind: "approval", to_email: client.email, subject, proof_id: proof.id, ...(sent.ok ? { provider_id: sent.id } : { status: "failed", error: sent.error }) });
  return sent.ok ? { ok: true } : sent;
}

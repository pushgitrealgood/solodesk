import "server-only";

/** Email is switched on once RESEND_API_KEY and EMAIL_FROM (e.g. "invoices@yourdomain.co.uk") are set. */
export const emailReady = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** A plain, friendly email: your business name (and logo), a message, one button, and a small footer. */
export function emailHtml({ business, logo, heading, lines, button, footer, brand = true, unsubscribe }: { business: string; logo?: string | null; heading: string; lines: string[]; button?: { label: string; href: string }; footer?: string; brand?: boolean; unsubscribe?: string }) {
  return `<!doctype html><html><body style="margin:0;background:#f6f6f3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#1d1d1b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border:1px solid #e2e2de;border-radius:6px">
<tr><td style="padding:28px 28px 8px">${logo ? `<img src="${esc(logo)}" alt="" height="40" style="max-height:40px;margin-bottom:12px;display:block">` : ""}<div style="font-size:13px;color:#6e6e69">${esc(business)}</div>
<h1 style="font-size:20px;margin:6px 0 0;font-weight:600">${esc(heading)}</h1></td></tr>
<tr><td style="padding:12px 28px;font-size:15px;line-height:1.55">${lines.map((l) => `<p style="margin:0 0 12px">${esc(l)}</p>`).join("")}</td></tr>
${button ? `<tr><td style="padding:4px 28px 28px"><a href="${esc(button.href)}" style="display:inline-block;background:#1a8a4c;color:#fff;text-decoration:none;font-weight:600;padding:11px 18px;border-radius:6px">${esc(button.label)}</a></td></tr>` : ""}
</table>
<p style="font-size:12px;color:#6e6e69;margin:16px 0 0">${esc(footer ?? (brand ? `Sent by ${business} using DeskPop. Reply to this email to reach ${business}.` : `Reply to this email to reach ${business}.`))}</p>
${unsubscribe ? `<p style="font-size:12px;color:#6e6e69;margin:8px 0 0"><a href="${esc(unsubscribe)}" style="color:#6e6e69">Stop these tips</a></p>` : ""}
</td></tr></table></body></html>`;
}

export const emailText = ({ heading, lines, button }: { heading: string; lines: string[]; button?: { label: string; href: string } }) =>
  [heading, "", ...lines, ...(button ? ["", `${button.label}: ${button.href}`] : [])].join("\n");

/** Sends through Resend. From shows your business name ("Becky Moss Design via DeskPop"); replies go to your email. */
/** `fromAddress` (with the domain-capable key) sends from a business's own verified domain (Pro). */
export async function sendEmail({ to, subject, html, text, fromName, replyTo, brand = true, fromAddress, headers }: { to: string; subject: string; html: string; text: string; fromName: string; replyTo?: string; brand?: boolean; fromAddress?: string; headers?: Record<string, string> }) {
  if (!emailReady()) return { ok: false as const, error: "Email isn't set up yet" };
  const own = !!(fromAddress && process.env.RESEND_ADMIN_KEY);
  const from = `${fromName.replace(/[<>"]/g, "")}${brand && !own ? " via DeskPop" : ""} <${own ? fromAddress : process.env.EMAIL_FROM}>`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${own ? process.env.RESEND_ADMIN_KEY : process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, html, text, ...(replyTo ? { reply_to: replyTo } : {}), ...(headers ? { headers } : {}) }),
  });
  const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!res.ok || !body.id) return { ok: false as const, error: body.message ?? `Email failed (${res.status})` };
  return { ok: true as const, id: body.id };
}

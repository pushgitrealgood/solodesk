// Supabase Auth "Send Email" hook: Supabase hands every sign-in email to this function instead of
// sending it, so each finance app (DeskPop, Check my Balance, Split App) gets its own branded email.
// Enable in the dashboard: Authentication > Hooks > Send Email > HTTPS, URL = this function.
// Secrets: SEND_EMAIL_HOOK_SECRET (from the hook settings, "v1,whsec_..."), RESEND_API_KEY.
import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";
import { appFor, render, type Action } from "./templates.ts";

type Payload = {
  user: { email: string; new_email?: string; user_metadata?: Record<string, unknown> };
  email_data: { token: string; token_hash: string; redirect_to: string; email_action_type: string; site_url: string; token_new?: string; token_hash_new?: string };
};

const fail = (status: number, message: string) => new Response(JSON.stringify({ error: { http_code: status, message } }), { status, headers: { "Content-Type": "application/json" } });

async function send(to: string, mail: ReturnType<typeof render>) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: mail.from, to: [to], subject: mail.subject, html: mail.html, text: mail.text }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return fail(405, "POST only");
  const body = await req.text();
  let p: Payload;
  try {
    const secret = (Deno.env.get("SEND_EMAIL_HOOK_SECRET") ?? "").replace("v1,whsec_", "");
    p = new Webhook(secret).verify(body, Object.fromEntries(req.headers)) as Payload;
  } catch {
    return fail(401, "Bad signature");
  }

  const d = p.email_data;
  const app = appFor(d.redirect_to || d.site_url);
  const verify = (hash: string, type: string) =>
    `${Deno.env.get("SUPABASE_URL")}/auth/v1/verify?token=${encodeURIComponent(hash)}&type=${encodeURIComponent(type)}&redirect_to=${encodeURIComponent(d.redirect_to || d.site_url)}`;

  try {
    const type = d.email_action_type;
    if (type === "email_change") {
      // Supabase's naming: token_hash_new goes to the CURRENT address, token_hash to the new one
      if (d.token_hash_new) await send(p.user.email, render(app, "email_change_current", verify(d.token_hash_new, "email_change")));
      if (p.user.new_email) await send(p.user.new_email, render(app, "email_change", verify(d.token_hash, "email_change")));
    } else if (type === "reauthentication") {
      await send(p.user.email, render(app, "reauthentication", "", d.token));
    } else {
      const action: Action = type === "signup" || type === "magiclink" || type === "recovery" || type === "invite" ? type : "magiclink";
      await send(p.user.email, render(app, action, verify(d.token_hash, type)));
    }
  } catch (e) {
    console.error(e);
    return fail(500, "Couldn't send the email");
  }
  return new Response("{}", { headers: { "Content-Type": "application/json" } });
});

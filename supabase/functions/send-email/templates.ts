// Sign-in emails for the finance apps that share this Supabase project. Each app gets its own
// sender name, subject and look; all send from signin@mail.deskpop.co.uk (the verified domain).
// DeskPop's confirmation and sign-in link emails match its old Supabase templates word for word.

export type AppId = "deskpop" | "checkmybalance" | "split";
export type Action = "signup" | "magiclink" | "recovery" | "invite" | "email_change" | "email_change_current" | "reauthentication";

type Brand = { name: string; site: string; button: string; logo: string };

const initial = (letter: string, bg: string) =>
  `<div style="width:40px;height:40px;border-radius:9px;background:${bg};color:#fff;font-weight:700;font-size:20px;line-height:40px;text-align:center">${letter}</div>`;

export const BRANDS: Record<AppId, Brand> = {
  deskpop: {
    name: "DeskPop",
    site: "deskpop.co.uk",
    button: "#1a8a4c",
    logo: `<img src="https://deskpop.co.uk/apple-icon.png" width="40" height="40" alt="DeskPop" style="border-radius:9px;display:block">`,
  },
  checkmybalance: { name: "Check my Balance", site: "checkmybalance.netlify.app", button: "#1c1917", logo: initial("£", "#1c1917") },
  split: { name: "Split App", site: "splitapp-uk.netlify.app", button: "#1c1917", logo: initial("÷", "#1c1917") },
};

/** Which app sent the person: from the address the link returns to. Anything unknown is DeskPop. */
export function appFor(redirectTo: string | undefined): AppId {
  let host = "";
  try {
    host = new URL(redirectTo ?? "").host;
  } catch {
    return "deskpop";
  }
  if (host === "checkmybalance.netlify.app" || host.endsWith("--checkmybalance.netlify.app") || host === "localhost:3100") return "checkmybalance";
  if (host === "splitapp-uk.netlify.app" || host.endsWith("--splitapp-uk.netlify.app") || host === "localhost:3200" || host === "localhost:3201") return "split";
  return "deskpop";
}

type Copy = { subject: string; heading: string; body: string; button?: string; footnote: string };

function copy(app: AppId, action: Action): Copy {
  const n = BRANDS[app].name;
  switch (action) {
    case "signup":
      return {
        subject: `Confirm your email for ${n}`,
        heading: `Welcome to ${n}`,
        body: "Confirm your email to finish signing up. The link expires in an hour.",
        button: "Confirm and sign in",
        footnote: "Didn't sign up? You can ignore this email.",
      };
    case "magiclink":
      return {
        subject: `Your ${n} sign-in link`,
        heading: `Sign in to ${n}`,
        body: "Click below to sign in. The link works once and expires in an hour.",
        button: "Sign in",
        footnote: "Didn't ask for this? You can ignore this email.",
      };
    case "recovery":
      return {
        subject: `Reset your ${n} password`,
        heading: "Reset your password",
        body: "Click below to choose a new password. The link works once and expires in an hour.",
        button: "Choose a new password",
        footnote: "Didn't ask for this? You can ignore this email; your password stays the same.",
      };
    case "invite":
      return {
        subject: `You're invited to ${n}`,
        heading: `You're invited to ${n}`,
        body: "Click below to accept and set up your account.",
        button: "Accept invite",
        footnote: "Not expecting this? You can ignore this email.",
      };
    case "email_change":
      return {
        subject: `Confirm your new email for ${n}`,
        heading: "Confirm your new email",
        body: "Click below to use this address for your account.",
        button: "Confirm new email",
        footnote: "Didn't ask for this? You can ignore this email.",
      };
    case "email_change_current":
      return {
        subject: `Confirm your email change for ${n}`,
        heading: "Confirm your email change",
        body: "Someone asked to change the email on your account. Click below if it was you.",
        button: "Confirm the change",
        footnote: "Wasn't you? Ignore this email and your email stays the same.",
      };
    case "reauthentication":
      return {
        subject: `Your ${n} code`,
        heading: "Your code",
        body: "Enter this code to confirm it's you:",
        footnote: "Didn't ask for this? You can ignore this email.",
      };
  }
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The email for one app and action: link for buttons, code for reauthentication. */
export function render(app: AppId, action: Action, link: string, code?: string) {
  const b = BRANDS[app];
  const c = copy(app, action);
  const cta = c.button
    ? `<tr><td style="padding:8px 28px 24px"><a href="${esc(link)}" style="display:inline-block;background:${b.button};color:#fff;text-decoration:none;font-weight:600;padding:11px 18px;border-radius:6px">${c.button}</a></td></tr>`
    : `<tr><td style="padding:8px 28px 24px"><div style="display:inline-block;font-size:26px;letter-spacing:6px;font-weight:700;font-family:Menlo,Consolas,monospace">${esc(code ?? "")}</div></td></tr>`;
  const html = `<!doctype html><html><body style="margin:0;background:#f6f6f3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#1d1d1b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fff;border:1px solid #e2e2de;border-radius:6px">
<tr><td style="padding:28px 28px 4px">${b.logo}</td></tr>
<tr><td style="padding:16px 28px 0"><h1 style="font-size:20px;margin:0;font-weight:600">${c.heading}</h1></td></tr>
<tr><td style="padding:12px 28px;font-size:15px;line-height:1.55"><p style="margin:0">${c.body}</p></td></tr>
${cta}
<tr><td style="padding:0 28px 28px;font-size:13px;color:#6e6e69">${c.footnote}</td></tr>
</table>
<p style="font-size:12px;color:#6e6e69;margin:16px 0 0">${b.name} · ${b.site}</p>
</td></tr></table></body></html>`;
  const text = `${c.heading}\n\n${c.body}\n\n${c.button ? link : code ?? ""}\n\n${c.footnote}\n\n${b.name} · ${b.site}`;
  return { subject: c.subject, html, text, from: `${b.name} <signin@mail.deskpop.co.uk>` };
}

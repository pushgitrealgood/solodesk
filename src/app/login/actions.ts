"use server";

import { redirect } from "next/navigation";
import { cleanCode } from "@/lib/referral-code";
import { siteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { captchaMessage } from "@/lib/captcha";

export interface LoginState {
  sent?: string;
  error?: string;
}


/** Emails a sign-in link (new emails get an account on first sign-in). */
export async function sendLink(_prev: LoginState | null, fd: FormData): Promise<LoginState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter your email address" };
  const supabase = await createClient();
  // an invite / partner code rides along in the link (and on a new account's metadata), not in a cookie
  const via = cleanCode(fd.get("via"));
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${await siteUrl()}/auth/callback${via ? `?via=${via}` : ""}`, shouldCreateUser: true, captchaToken: String(fd.get("captchaToken") ?? "") || undefined, ...(via ? { data: { via } } : {}) },
  });
  if (error) return { error: captchaMessage(error.message) };
  return { sent: email };
}

/** Google sign-in is switched on (Supabase has the Google keys, and GOOGLE_SIGN_IN=on is set so the button shows). */
export const googleReady = async () => process.env.GOOGLE_SIGN_IN === "on";

/** "Continue with Google": off to Google, back through /auth/callback (same as the email link). New Google users get an account. */
export async function signInWithGoogle(fd?: FormData) {
  if (!(await googleReady())) redirect("/login");
  const supabase = await createClient();
  const via = cleanCode(fd?.get("via"));
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await siteUrl()}/auth/callback${via ? `?via=${via}` : ""}`, queryParams: { prompt: "select_account" } },
  });
  if (error || !data.url) redirect("/login?error=google");
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

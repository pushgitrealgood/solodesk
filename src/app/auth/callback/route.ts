import { NextResponse, type NextRequest } from "next/server";
import { sendLifecycle } from "@/lib/lifecycle";
import { attachReferral } from "@/lib/referrals";
import { createAdminClient, createClient } from "@/lib/supabase/server";

/** The sign-in email's link, and Google sign-in, land here with a one-time code: swap it for a session. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const url = request.nextUrl.clone();
  url.search = "";
  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      url.pathname = "/app";
      // a brand-new account (first confirmed sign-in just now): /app?welcome=1 lets analytics count the sign-up once
      const u = data.user;
      const first = u?.email_confirmed_at ?? u?.created_at;
      if (u && first && Date.now() - Date.parse(first) < 10 * 60_000 && Math.abs(Date.parse(u.last_sign_in_at ?? first) - Date.parse(first)) < 60_000) {
        url.searchParams.set("welcome", "1");
        // a new account from an invite or partner link
        const via = request.nextUrl.searchParams.get("via") || (u.user_metadata?.via as string | undefined);
        if (via) await attachReferral(u.id, u.email, via).catch(() => {});
        // the welcome email (once; a failure never blocks signing in)
        await sendLifecycle(createAdminClient(), u, "welcome").catch(() => {});
      }
      return NextResponse.redirect(url);
    }
  }
  url.pathname = "/login";
  // Google sends ?error=… (e.g. they pressed Cancel); the email link just has a bad or used code
  url.searchParams.set("error", request.nextUrl.searchParams.has("error") ? "google" : "link");
  return NextResponse.redirect(url);
}

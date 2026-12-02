import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** The sign-in email's link, and Google sign-in, land here with a one-time code: swap it for a session. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const url = request.nextUrl.clone();
  url.search = "";
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      url.pathname = "/app";
      return NextResponse.redirect(url);
    }
  }
  url.pathname = "/login";
  // Google sends ?error=… (e.g. they pressed Cancel); the email link just has a bad or used code
  url.searchParams.set("error", request.nextUrl.searchParams.has("error") ? "google" : "link");
  return NextResponse.redirect(url);
}

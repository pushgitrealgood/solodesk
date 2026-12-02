import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refreshes the Supabase session cookie and keeps /app behind sign-in. Runs only on signed-in pages and sign-in itself
 * (see `matcher`); public pages (home, client pages, private links) skip it entirely. getClaims checks the login locally
 * (signed token), so most requests make no call to Supabase at all.
 */
const MAIN_HOSTS = ["deskpop.co.uk", "www.deskpop.co.uk"];
const isMainHost = (host: string) => MAIN_HOSTS.includes(host) || host.endsWith(".netlify.app") || host.startsWith("localhost") || host.startsWith("127.0.0.1");

export async function proxy(request: NextRequest) {
  // a business's own client-page address (white label) only serves client pages; the rest lives on deskpop.co.uk
  const host = (request.headers.get("host") ?? "").toLowerCase();
  if (!isMainHost(host)) return NextResponse.redirect(new URL(request.nextUrl.pathname + request.nextUrl.search, "https://deskpop.co.uk"));
  if (request.nextUrl.pathname === "/") return NextResponse.next();

  let response = NextResponse.next({ request });

  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = !!data?.claims?.sub;

  if (!signedIn && request.nextUrl.pathname.startsWith("/app")) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/", "/app/:path*", "/login", "/auth/:path*"],
};

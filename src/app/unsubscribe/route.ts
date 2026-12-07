import { NextResponse, type NextRequest } from "next/server";
import { validUnsubscribe } from "@/lib/lifecycle";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * "Stop these tips" from DeskPop's onboarding emails. GET shows a button (so link scanners in mail apps don't unsubscribe
 * anyone); POST turns tips off (the button, and one-click List-Unsubscribe from Gmail / Apple Mail).
 */
const page = (body: string) =>
  new NextResponse(
    `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Email tips · DeskPop</title></head>
<body style="margin:0;background:#f6f6f3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#1d1d1b"><main style="max-width:460px;margin:64px auto;padding:28px;background:#fff;border:1px solid #e2e2de;border-radius:6px">${body}</main></body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8" } },
  );

const params = (req: NextRequest) => ({ u: req.nextUrl.searchParams.get("u") ?? "", t: req.nextUrl.searchParams.get("t") ?? "" });
const ok = ({ u, t }: { u: string; t: string }) => /^[0-9a-f-]{36}$/.test(u) && validUnsubscribe(u, t);

export function GET(req: NextRequest) {
  const p = params(req);
  if (!ok(p)) return page(`<h1 style="font-size:20px;margin:0 0 8px">That link doesn't work</h1><p>You can turn tips off in DeskPop under Account → Connections.</p>`);
  return page(`<h1 style="font-size:20px;margin:0 0 8px">Stop tips from DeskPop?</h1>
<p style="line-height:1.5">You won't get any more getting-started tips. Emails about your account and your bill still come.</p>
<form method="post"><button style="background:#1a8a4c;color:#fff;border:0;font-weight:600;font-size:15px;padding:11px 18px;border-radius:6px;cursor:pointer">Stop tips</button></form>`);
}

export async function POST(req: NextRequest) {
  const p = params(req);
  if (!ok(p)) return page(`<h1 style="font-size:20px;margin:0 0 8px">That link doesn't work</h1><p>You can turn tips off in DeskPop under Account → Connections.</p>`);
  await createAdminClient().from("businesses").upsert({ owner_id: p.u, tips_email: false }, { onConflict: "owner_id" });
  return page(`<h1 style="font-size:20px;margin:0 0 8px">Done</h1><p style="line-height:1.5">No more tips. You can turn them back on in DeskPop under Account → Connections.</p>`);
}

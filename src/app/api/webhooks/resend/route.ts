import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

/** Resend webhook (signed with Svix): updates each email's status (delivered, bounced, complained). Set RESEND_WEBHOOK_SECRET. */
export async function POST(req: Request) {
  const raw = await req.text();
  const id = req.headers.get("svix-id");
  const ts = req.headers.get("svix-timestamp");
  const sigs = req.headers.get("svix-signature");
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret || !id || !ts || !sigs || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return new NextResponse("Bad signature", { status: 400 });
  const expected = createHmac("sha256", Buffer.from(secret.replace(/^whsec_/, ""), "base64")).update(`${id}.${ts}.${raw}`).digest();
  const ok = sigs.split(" ").some((s) => {
    const got = Buffer.from(s.split(",")[1] ?? "", "base64");
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
  if (!ok) return new NextResponse("Bad signature", { status: 400 });

  const event = JSON.parse(raw) as { type: string; data: { email_id?: string; bounce?: { message?: string } } };
  const status = { "email.delivered": "delivered", "email.bounced": "bounced", "email.complained": "complained" }[event.type];
  if (status && event.data.email_id) {
    await createAdminClient()
      .from("emails")
      .update({ status, ...(status === "bounced" ? { error: event.data.bounce?.message ?? "Bounced" } : {}) })
      .eq("provider_id", event.data.email_id);
  }
  return NextResponse.json({ received: true });
}

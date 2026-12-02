import { NextResponse } from "next/server";
import { emailReady } from "@/lib/email";
import { can } from "@/lib/plans";
import { emailInvoice } from "@/lib/notify";
import { createAdminClient } from "@/lib/supabase/server";

const DAYS = [1, 7, 14]; // reminders this many days after the due date

/** Daily: polite reminders for overdue invoices, for businesses that turned chasers on (Account → Email). Needs CRON_SECRET. */
export async function POST(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new NextResponse("Nope", { status: 401 });
  if (!emailReady()) return NextResponse.json({ sent: 0, note: "email not set up" });
  const db = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);
  const { data: owners } = await db.from("businesses").select("owner_id, plan, plan_status").eq("email_chasers", true);
  let sent = 0;
  for (const { owner_id, ...plan } of owners ?? []) {
    if (!can(plan, "email")) continue;
    const { data: due } = await db.from("invoices").select("id, due_date, chasers_sent, last_chased_at").eq("owner_id", owner_id).eq("status", "sent").lt("due_date", today).lt("chasers_sent", DAYS.length);
    for (const inv of due ?? []) {
      const daysLate = Math.floor((Date.parse(today) - Date.parse(inv.due_date)) / 86_400_000);
      const recently = inv.last_chased_at && Date.now() - Date.parse(inv.last_chased_at) < 20 * 3_600_000;
      if (daysLate >= DAYS[inv.chasers_sent] && !recently) {
        const r = await emailInvoice(db, owner_id, inv.id, inv.chasers_sent + 1);
        if (r.ok) sent++;
      }
    }
  }
  return NextResponse.json({ sent });
}

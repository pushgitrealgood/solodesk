import { NextResponse } from "next/server";
import { generateRecurring } from "@/lib/recurring";
import { createAdminClient } from "@/lib/supabase/server";
import { runLifecycle } from "@/lib/lifecycle";
import { checkPendingDomains } from "@/lib/whitelabel";
import { POST as chasers } from "../chasers/route";

/** Every morning: recurring invoices first (so new ones can be emailed), overdue reminders, domain checks, then DeskPop's own onboarding emails. Needs CRON_SECRET. */
export async function POST(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new NextResponse("Nope", { status: 401 });
  const db = createAdminClient();
  const recurring = await generateRecurring(db).catch((e) => `error: ${e.message}`);
  const chased = await (await chasers(req)).json().catch(() => ({}));
  const domains = await checkPendingDomains(db).catch((e) => `error: ${e.message}`);
  const lifecycle = await runLifecycle(db).catch((e) => `error: ${e.message}`);
  return NextResponse.json({ recurring, chasers: chased, domainsChecked: domains, lifecycle });
}

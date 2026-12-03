"use server";

import { revalidatePath } from "next/cache";
import { cleanCode, isAdmin } from "@/lib/referrals";
import { createAdminClient, requireUser } from "@/lib/supabase/server";

async function admin() {
  const { userId } = await requireUser();
  if (!isAdmin(userId)) throw new Error("Not allowed");
  return createAdminClient();
}

export async function addAffiliate(_: unknown, fd: FormData): Promise<{ error?: string; ok?: string }> {
  const db = await admin();
  const code = cleanCode(String(fd.get("code") ?? ""));
  const name = String(fd.get("name") ?? "").trim().slice(0, 100);
  const email = String(fd.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const rate = Number(fd.get("rate") ?? 30) / 100;
  const months = Math.round(Number(fd.get("months") ?? 12));
  if (!code) return { error: "Code: 3–32 lower-case letters, numbers or dashes." };
  if (!name) return { error: "Add their name." };
  if (!(rate >= 0 && rate <= 1) || !(months >= 1 && months <= 120)) return { error: "Check the rate and months." };
  const { error } = await db.from("referrers").insert({ code, kind: "affiliate", name, email, commission_rate: rate, commission_months: months, notes: String(fd.get("notes") ?? "").slice(0, 1000) });
  if (error) return { error: error.code === "23505" ? "That code is taken." : error.message };
  revalidatePath("/app/admin/referrals");
  return { ok: `Added ${name}: deskpop.co.uk/?via=${code}` };
}

export async function setActive(id: string, active: boolean) {
  const db = await admin();
  await db.from("referrers").update({ active }).eq("id", id).eq("kind", "affiliate");
  revalidatePath("/app/admin/referrals");
}

/** Records a payout: everything owed is marked paid, and refunded commissions already paid come off it. */
export async function markPaid(id: string) {
  const db = await admin();
  const now = new Date().toISOString();
  await db.from("referral_earnings").update({ status: "paid", settled_at: now }).eq("referrer_id", id).eq("kind", "commission").eq("status", "pending");
  await db.from("referral_earnings").update({ status: "reversed", settled_at: now }).eq("referrer_id", id).eq("kind", "commission").eq("status", "clawback");
  revalidatePath("/app/admin/referrals");
}

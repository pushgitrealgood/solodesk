"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { nextNumbering, type InvoiceDraft } from "@/lib/invoice-draft";
import { can, FREE_CLIENT_LIMIT } from "@/lib/plans";
import { requireUser } from "@/lib/supabase/server";
import type { InvoiceItem } from "@/lib/types";

const clip = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
const num = (v: unknown) => {
  const n = Number(String(v ?? "").replace(/[£,\s]/g, ""));
  return Number.isFinite(n) ? n : 0;
};
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

/**
 * Brings an invoice made in the free generator into the signed-in account: fills in their business details where
 * they're still blank, adds the client (unless one with that name exists, or the Free plan is full), and creates a
 * draft invoice. On an account with no invoices yet, the generator's number is kept and numbering carries on from it.
 */
export async function importToolInvoice(json: string) {
  const { supabase, userId } = await requireUser();
  let d: InvoiceDraft;
  try {
    d = JSON.parse(json);
  } catch {
    throw new Error("That invoice couldn't be read");
  }
  if (!d || typeof d !== "object" || !Array.isArray(d.items)) throw new Error("That invoice couldn't be read");

  // your details: only fill what's blank
  const { data: biz } = await supabase.from("businesses").select("name, email, address, payment_details").eq("owner_id", userId).maybeSingle();
  const lines = clip(d.fromDetails, 600).split("\n").map((l) => l.trim()).filter(Boolean);
  const email = lines.find((l) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(l)) ?? "";
  const address = lines.filter((l) => l !== email).join("\n");
  const patch: Record<string, string> = {};
  if (!biz?.name && clip(d.fromName, 120)) patch.name = clip(d.fromName, 120);
  if (!biz?.email && email) patch.email = email;
  if (!biz?.address && address) patch.address = address;
  if (!biz?.payment_details && clip(d.payment, 600)) patch.payment_details = clip(d.payment, 600);

  // the client
  let client_id: string | null = null;
  const clientName = clip(d.toName, 120);
  if (clientName) {
    const { data: existing } = await supabase.from("clients").select("id").ilike("name", clientName.replace(/[%_]/g, "\\$&")).limit(1).maybeSingle();
    if (existing) client_id = existing.id;
    else {
      let room = true;
      if (!can(await supabase.from("businesses").select("plan, plan_status").eq("owner_id", userId).maybeSingle().then((r) => r.data), "unlimited_clients")) {
        const { count } = await supabase.from("clients").select("id", { count: "exact", head: true }).neq("status", "past");
        room = (count ?? 0) < FREE_CLIENT_LIMIT;
      }
      if (room) {
        const { data: c, error } = await supabase.from("clients").insert({ name: clientName, address: clip(d.toDetails, 600), status: "active" }).select("id").single();
        if (error) throw new Error(error.message);
        client_id = c.id;
      }
    }
  }

  // the lines (VAT, which DeskPop invoices don't have a field for, becomes its own line)
  const items: InvoiceItem[] = d.items
    .slice(0, 50)
    .map((it) => ({ description: clip(it?.description, 300), quantity: num(it?.qty) || 1, unit_price: Math.round(num(it?.price) * 100) / 100 }))
    .filter((it) => it.description || it.unit_price);
  const sub = items.reduce((s, it) => s + it.quantity * it.unit_price, 0);
  if (d.vat && sub > 0) items.push({ description: `VAT at 20%${clip(d.vatNumber, 30) ? ` (VAT no. ${clip(d.vatNumber, 30)})` : ""}`, quantity: 1, unit_price: Math.round(sub * 20) / 100 });
  const total = Math.round(items.reduce((s, it) => s + it.quantity * it.unit_price, 0) * 100) / 100;

  // the number: keep theirs on a fresh account, and carry on from it
  const { count: invoiceCount } = await supabase.from("invoices").select("id", { count: "exact", head: true });
  const wanted = clip(d.number, 30);
  const numbering = wanted ? nextNumbering(wanted) : null;
  let number: string;
  if (!invoiceCount && wanted && numbering) {
    number = wanted;
    patch.invoice_prefix = numbering.prefix;
    (patch as Record<string, unknown>).next_invoice_number = numbering.next;
  } else {
    const { data, error } = await supabase.rpc("take_invoice_number");
    if (error) throw new Error(error.message);
    number = data as string;
  }
  if (Object.keys(patch).length) {
    const { error } = await supabase.from("businesses").upsert({ owner_id: userId, ...patch }, { onConflict: "owner_id" });
    if (error) throw new Error(error.message);
  }

  const today = new Date().toISOString().slice(0, 10);
  const issue = isDate(clip(d.issued, 10)) ? clip(d.issued, 10) : today;
  const due = isDate(clip(d.due, 10)) && clip(d.due, 10) >= issue ? clip(d.due, 10) : new Date(Date.parse(issue) + 14 * 86_400_000).toISOString().slice(0, 10);
  const { data: invoice, error } = await supabase
    .from("invoices")
    .insert({ number, client_id, issue_date: issue, due_date: due, items, total, notes: clip(d.notes, 1000) })
    .select("id")
    .single();
  if (error) throw new Error(error.code === "23505" ? `You already have an invoice numbered ${number}` : error.message);
  revalidatePath("/app", "layout");
  redirect(`/app/invoices/${invoice.id}?imported=1`);
}

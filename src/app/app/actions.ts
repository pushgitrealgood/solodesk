"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hashPin, isValidPin } from "@/lib/portal";
import { can, FREE_CLIENT_LIMIT, FREE_PORTAL_LIMIT } from "@/lib/plans";
import { requireUser } from "@/lib/supabase/server";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/tax";
import type { InvoiceItem, InvoiceStatus } from "@/lib/types";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const optionalDate = (fd: FormData, k: string) => (isDate(str(fd, k)) ? str(fd, k) : null);
const optionalMoney = (fd: FormData, k: string) => {
  const n = Number(str(fd, k).replace(/[£,\s]/g, ""));
  return str(fd, k) && Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
};
const uuid = (s: string) => (/^[0-9a-f-]{36}$/.test(s) ? s : null);

function check<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data;
}

/** Like check, for a query that must return a row. */
function must<T>(result: { data: T; error: { message: string } | null }): NonNullable<T> {
  const data = check(result);
  if (data == null) throw new Error("Not found");
  return data;
}

const refresh = () => revalidatePath("/app", "layout");

/** The signed-in account's plan row (for feature checks). */
async function planRow(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"], userId: string) {
  const { data } = await supabase.from("businesses").select("plan, plan_status").eq("owner_id", userId).maybeSingle();
  return data;
}

// ───────── business ─────────

export async function saveBusiness(fd: FormData) {
  const { supabase, userId } = await requireUser();
  const plan = str(fd, "student_loan_plan");
  check(
    await supabase.from("businesses").upsert({
      owner_id: userId,
      name: str(fd, "name"),
      your_name: str(fd, "your_name"),
      email: str(fd, "email"),
      phone: str(fd, "phone"),
      address: str(fd, "address"),
      payment_details: str(fd, "payment_details"),
      invoice_prefix: str(fd, "invoice_prefix") || "INV-",
      next_invoice_number: Math.max(1, Math.floor(Number(str(fd, "next_invoice_number")) || 1)),
      payment_terms_days: Math.min(365, Math.max(0, Math.floor(Number(str(fd, "payment_terms_days")) || 0))),
      student_loan_plan: ["plan1", "plan2", "plan4", "plan5", "postgrad"].includes(plan) ? plan : null,
      scottish_taxpayer: fd.get("scottish_taxpayer") === "on",
      mtd_on: fd.get("mtd_on") === "on",
      mtd_calendar: fd.get("mtd_calendar") === "on",
      business_type: str(fd, "business_type") === "limited" ? "limited" : "sole_trader",
      ...(/^#[0-9a-fA-F]{6}$/.test(str(fd, "brand_color")) ? { brand_color: str(fd, "brand_color") } : fd.has("brand_color") ? { brand_color: null } : {}),
      year_end_month: Math.min(12, Math.max(1, Math.floor(Number(str(fd, "year_end_month")) || 3))),
    }),
  );
  refresh();
}

// ───────── clients ─────────

function clientFields(fd: FormData) {
  const status = str(fd, "status");
  return {
    name: str(fd, "name"),
    contact_name: str(fd, "contact_name"),
    email: str(fd, "email"),
    phone: str(fd, "phone"),
    address: str(fd, "address"),
    notes: str(fd, "notes"),
    status: ["lead", "active", "past"].includes(status) ? status : "active",
  };
}

export async function createClient(fd: FormData) {
  const { supabase, userId } = await requireUser();
  if (!can(await planRow(supabase, userId), "unlimited_clients")) {
    const { count } = await supabase.from("clients").select("id", { count: "exact", head: true }).neq("status", "past");
    if ((count ?? 0) >= FREE_CLIENT_LIMIT) redirect("/app/billing?limit=clients");
  }
  const fields = clientFields(fd);
  if (!fields.name) throw new Error("Give the client a name");
  const client = must(await supabase.from("clients").insert(fields).select("id").single());
  refresh();
  redirect(`/app/clients/${client.id}`);
}

export async function updateClient(fd: FormData) {
  const { supabase } = await requireUser();
  const id = uuid(str(fd, "id"));
  const fields = clientFields(fd);
  if (!id || !fields.name) throw new Error("Give the client a name");
  check(await supabase.from("clients").update(fields).eq("id", id));
  refresh();
}

export async function deleteClient(fd: FormData) {
  const { supabase } = await requireUser();
  const id = uuid(str(fd, "id"));
  if (id) {
    // projects live under their client, so they go with it; invoices and money stay for the books
    check(await supabase.from("projects").delete().eq("client_id", id));
    check(await supabase.from("clients").delete().eq("id", id));
  }
  refresh();
  redirect("/app/clients");
}

/** Sets the portal PIN (turns the portal on) or, with "off", turns it off. A new link signs everyone out too. */
export async function setPortalPin(fd: FormData): Promise<void> {
  const { supabase } = await requireUser();
  const id = uuid(str(fd, "id"));
  if (!id) return;
  const action = str(fd, "action");
  if (action === "off") {
    check(await supabase.from("clients").update({ pin_hash: null }).eq("id", id));
  } else if (action === "new_link") {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    const key = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    check(await supabase.from("clients").update({ portal_key: key }).eq("id", id));
  } else {
    const pin = str(fd, "pin");
    if (!isValidPin(pin)) throw new Error("The PIN must be 4 to 8 digits");
    const { data: me } = await supabase.auth.getClaims();
    const owner = me?.claims?.sub as string;
    if (!can(await planRow(supabase, owner), "client_pages")) {
      const { count } = await supabase.from("clients").select("id", { count: "exact", head: true }).not("pin_hash", "is", null).neq("id", id);
      if ((count ?? 0) >= FREE_PORTAL_LIMIT) redirect("/app/billing?limit=portal");
    }
    check(
      await supabase
        .from("clients")
        .update({ pin_hash: await hashPin(pin), failed_attempts: 0, lockouts: 0, locked_until: null })
        .eq("id", id),
    );
  }
  refresh();
}

// ───────── projects ─────────

function projectFields(fd: FormData) {
  const status = str(fd, "status");
  return {
    name: str(fd, "name"),
    client_id: uuid(str(fd, "client_id")),
    status: ["enquiry", "quoted", "active", "on_hold", "done"].includes(status) ? status : "active",
    due: optionalDate(fd, "due"),
    quote: optionalMoney(fd, "quote"),
    notes: str(fd, "notes"),
    shared: fd.get("shared") === "on",
    hourly_rate: optionalMoney(fd, "hourly_rate"),
    pricing: ["fixed", "items", "hourly"].includes(str(fd, "pricing")) ? str(fd, "pricing") : "fixed",
    ...(str(fd, "pricing") === "items" ? (({ items, total }) => ({ items, quote: total }))(itemsFrom(fd)) : {}),
  };
}

export async function createProject(fd: FormData) {
  const { supabase } = await requireUser();
  const fields = projectFields(fd);
  if (!fields.name) throw new Error("Give the project a name");
  const project = must(await supabase.from("projects").insert({ ...fields, shared: true }).select("id").single());
  refresh();
  redirect(`/app/projects/${project.id}`);
}

export async function updateProject(fd: FormData) {
  const { supabase } = await requireUser();
  const id = uuid(str(fd, "id"));
  const fields = projectFields(fd);
  if (!id || !fields.name) throw new Error("Give the project a name");
  check(await supabase.from("projects").update(fields).eq("id", id));
  refresh();
}

export async function setProjectStatus(id: string, status: string) {
  const { supabase } = await requireUser();
  if (!uuid(id) || !["enquiry", "quoted", "active", "on_hold", "done"].includes(status)) return;
  check(await supabase.from("projects").update({ status }).eq("id", id));
  refresh();
}

export async function deleteProject(fd: FormData) {
  const { supabase } = await requireUser();
  const id = uuid(str(fd, "id"));
  if (id) check(await supabase.from("projects").delete().eq("id", id));
  refresh();
  const clientId = uuid(str(fd, "client_id"));
  redirect(clientId ? `/app/clients/${clientId}` : "/app");
}

// ───────── tasks ─────────

export async function addTask(fd: FormData) {
  const { supabase } = await requireUser();
  const project_id = uuid(str(fd, "project_id"));
  const title = str(fd, "title");
  if (!project_id || !title) return;
  check(
    await supabase.from("tasks").insert({
      project_id,
      title,
      due: optionalDate(fd, "due"),
      for_client: fd.get("for_client") === "on",
      visible_to_client: fd.get("private") !== "on",
    }),
  );
  refresh();
}

export async function toggleTask(id: string, done: boolean) {
  const { supabase } = await requireUser();
  if (!uuid(id)) return;
  check(await supabase.from("tasks").update({ done, done_at: done ? new Date().toISOString() : null }).eq("id", id));
  refresh();
}

export async function deleteTask(id: string) {
  const { supabase } = await requireUser();
  if (!uuid(id)) return;
  check(await supabase.from("tasks").delete().eq("id", id));
  refresh();
}

// ───────── messages ─────────

export async function postMessage(fd: FormData) {
  const { supabase, userId } = await requireUser();
  const project_id = uuid(str(fd, "project_id"));
  const body = str(fd, "body");
  if (!project_id || !body) return;
  const { data: business } = await supabase.from("businesses").select("your_name, name").eq("owner_id", userId).maybeSingle();
  check(
    await supabase.from("messages").insert({
      project_id,
      body: body.slice(0, 5000),
      from_client: false,
      author: business?.your_name || business?.name || "Me",
    }),
  );
  refresh();
}

// ───────── invoices ─────────

export async function createInvoice(fd: FormData) {
  const { supabase, userId } = await requireUser();
  const client_id = uuid(str(fd, "client_id"));
  const project_id = uuid(str(fd, "project_id"));
  const number = must(await supabase.rpc("take_invoice_number")) as string;
  const { data: business } = await supabase.from("businesses").select("payment_terms_days").eq("owner_id", userId).maybeSingle();
  const terms = business?.payment_terms_days ?? 14;
  const issue = new Date();
  const due = new Date(issue.getTime() + terms * 86_400_000);

  let items: InvoiceItem[] = [];
  if (project_id && fd.get("blank") !== "1") {
    const { data: project } = await supabase.from("projects").select("name, quote, pricing, items").eq("id", project_id).maybeSingle();
    if (project?.pricing === "items" && (project.items as InvoiceItem[])?.length) items = project.items as InvoiceItem[];
    else if (project) items = [{ description: project.name, quantity: 1, unit_price: Number(project.quote ?? 0) }];
  }
  const total = items.reduce((s, i) => s + i.quantity * i.unit_price, 0);
  const invoice = must(
    await supabase
      .from("invoices")
      .insert({
        number,
        client_id,
        project_id,
        issue_date: issue.toISOString().slice(0, 10),
        due_date: due.toISOString().slice(0, 10),
        items,
        total,
      })
      .select("id")
      .single(),
  );
  refresh();
  redirect(`/app/invoices/${invoice.id}`);
}

export async function saveInvoice(fd: FormData) {
  const { supabase } = await requireUser();
  const id = uuid(str(fd, "id"));
  if (!id) return;
  const descriptions = fd.getAll("item_description").map(String);
  const quantities = fd.getAll("item_quantity").map(Number);
  const prices = fd.getAll("item_unit_price").map((v) => Number(String(v).replace(/[£,\s]/g, "")));
  const items: InvoiceItem[] = descriptions
    .map((description, i) => ({
      description: description.trim(),
      quantity: Number.isFinite(quantities[i]) ? quantities[i] : 1,
      unit_price: Number.isFinite(prices[i]) ? Math.round(prices[i] * 100) / 100 : 0,
    }))
    .filter((i) => i.description || i.unit_price);
  const total = Math.round(items.reduce((s, i) => s + i.quantity * i.unit_price, 0) * 100) / 100;
  const number = str(fd, "number");
  check(
    await supabase
      .from("invoices")
      .update({
        ...(number ? { number } : {}),
        client_id: uuid(str(fd, "client_id")),
        project_id: uuid(str(fd, "project_id")),
        issue_date: optionalDate(fd, "issue_date") ?? undefined,
        due_date: optionalDate(fd, "due_date") ?? undefined,
        notes: str(fd, "notes"),
        items,
        total,
      })
      .eq("id", id),
  );
  // a paid invoice's income follows its total
  await supabase.from("transactions").update({ amount: total }).eq("invoice_id", id).gt("amount", 0);
  refresh();
}

/** Draft / sent / paid. Paid adds the income (on the paid date); un-paying removes it again. */
export async function setInvoiceStatus(fd: FormData) {
  const { supabase } = await requireUser();
  const id = uuid(str(fd, "id"));
  const status = str(fd, "status") as InvoiceStatus;
  if (!id || !["draft", "sent", "paid"].includes(status)) return;
  const paidDate = optionalDate(fd, "paid_date") ?? new Date().toISOString().slice(0, 10);
  const invoice = must(
    await supabase
      .from("invoices")
      .update({ status, paid_date: status === "paid" ? paidDate : null })
      .eq("id", id)
      .select("id, number, total, client_id, project_id")
      .single(),
  );
  if (status === "paid") {
    if (Number(invoice.total) > 0) {
      check(
        await supabase.from("transactions").upsert(
          {
            invoice_id: invoice.id,
            kind: "income",
            date: paidDate,
            amount: invoice.total,
            category: "Client work",
            description: `Invoice ${invoice.number}`,
            client_id: invoice.client_id,
            project_id: invoice.project_id,
          },
          { onConflict: "invoice_id" },
        ),
      );
    }
  } else {
    check(await supabase.from("transactions").delete().eq("invoice_id", id));
  }
  refresh();
}

export async function deleteInvoice(fd: FormData) {
  const { supabase } = await requireUser();
  const id = uuid(str(fd, "id"));
  const { data } = id ? await supabase.from("invoices").select("client_id").eq("id", id).maybeSingle() : { data: null };
  if (id) check(await supabase.from("invoices").delete().eq("id", id));
  refresh();
  redirect(data?.client_id ? `/app/clients/${data.client_id}` : "/app/invoices");
}

// ───────── income & expenses ─────────

const validCategory = (kind: string, category: string) =>
  (kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).some((c) => c.name === category);

export async function addTransaction(fd: FormData) {
  const { supabase } = await requireUser();
  const kind = str(fd, "kind") === "income" ? "income" : "expense";
  const amount = optionalMoney(fd, "amount");
  const date = optionalDate(fd, "date");
  const category = str(fd, "category");
  if (!amount || !date) throw new Error("Enter a date and an amount");
  check(
    await supabase.from("transactions").insert({
      kind,
      date,
      amount,
      category: validCategory(kind, category) ? category : kind === "income" ? "Client work" : "Other",
      description: str(fd, "description"),
      ...(await forTarget(supabase, str(fd, "for"))),
    }),
  );
  refresh();
}

/** "p:<project id>" (its client too), "c:<client id>" or "" → the transaction's client_id / project_id. */
async function forTarget(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"], value: string) {
  const id = uuid(value.slice(2));
  if (value.startsWith("p:") && id) {
    const { data } = await supabase.from("projects").select("id, client_id").eq("id", id).maybeSingle();
    if (data) return { project_id: data.id as string, client_id: data.client_id as string | null };
  }
  if (value.startsWith("c:") && id) return { project_id: null, client_id: id };
  return { project_id: null, client_id: null };
}

/** Moves a line to another client / project (or none). */
export async function setTransactionFor(id: string, value: string) {
  const { supabase } = await requireUser();
  if (!uuid(id)) return;
  check(await supabase.from("transactions").update(await forTarget(supabase, value)).eq("id", id).is("invoice_id", null));
  refresh();
}

export async function setTransactionCategory(id: string, category: string) {
  const { supabase } = await requireUser();
  if (!uuid(id)) return;
  const { data: t } = await supabase.from("transactions").select("kind").eq("id", id).maybeSingle();
  if (!t || !validCategory(t.kind, category)) return;
  check(await supabase.from("transactions").update({ category }).eq("id", id));
  refresh();
}

export async function deleteTransaction(id: string) {
  const { supabase } = await requireUser();
  if (!uuid(id)) return;
  // a paid invoice's income goes with the invoice: un-pay the invoice instead
  check(await supabase.from("transactions").delete().eq("id", id).is("invoice_id", null));
  refresh();
}

/** One CSV line → cells (quoted cells may hold commas and "" quotes). */
function csvCells(line: string) {
  const cells: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      cells.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

function parseDate(s: string) {
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const uk = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
  if (!uk) return null;
  const year = uk[3].length === 2 ? `20${uk[3]}` : uk[3];
  return `${year}-${uk[2].padStart(2, "0")}-${uk[1].padStart(2, "0")}`;
}

export interface ImportResult {
  added: number;
  skipped: number;
  error?: string;
}

/**
 * Bank statement CSV: needs a date column, a description column, and either one amount column (money out
 * negative) or separate paid in / paid out columns. Lines already imported (same date, amount and
 * description) are skipped. Income lands as Client work, spending as Other, to sort into categories after.
 */
export async function importCsv(_prev: ImportResult | null, fd: FormData): Promise<ImportResult> {
  const { supabase } = await requireUser();
  const file = fd.get("file");
  if (!(file instanceof File) || !file.size) return { added: 0, skipped: 0, error: "Choose a CSV file" };
  if (file.size > 2_000_000) return { added: 0, skipped: 0, error: "That file is too big (2 MB max)" };
  const lines = (await file.text()).replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return { added: 0, skipped: 0, error: "The file has no rows" };

  const header = csvCells(lines[0]).map((h) => h.toLowerCase());
  const find = (...names: string[]) => header.findIndex((h) => names.some((n) => h.includes(n)));
  const dateCol = find("date");
  const descCol = find("description", "details", "narrative", "name", "payee", "reference", "memo");
  const amountCol = find("amount", "value");
  const inCol = find("paid in", "money in", "credit", "in (");
  const outCol = find("paid out", "money out", "debit", "out (");
  if (dateCol < 0 || (amountCol < 0 && inCol < 0 && outCol < 0)) {
    return { added: 0, skipped: 0, error: "Couldn't find Date and Amount (or Paid in / Paid out) columns in the first row" };
  }

  const num = (s: string | undefined) => {
    const n = Number(String(s ?? "").replace(/[£,\s]/g, ""));
    return Number.isFinite(n) ? n : 0;
  };
  const rows = lines.slice(1).flatMap((line) => {
    const cells = csvCells(line);
    const date = parseDate(cells[dateCol] ?? "");
    let amount = amountCol >= 0 ? num(cells[amountCol]) : num(cells[inCol]) - Math.abs(num(cells[outCol]));
    if (amountCol < 0 && inCol < 0) amount = -Math.abs(num(cells[outCol]));
    if (!date || !amount) return [];
    const kind = amount > 0 ? ("income" as const) : ("expense" as const);
    return [
      {
        kind,
        date,
        amount: Math.round(Math.abs(amount) * 100) / 100,
        category: kind === "income" ? "Client work" : "Other",
        description: (descCol >= 0 ? cells[descCol] : "").slice(0, 300),
      },
    ];
  });
  if (!rows.length) return { added: 0, skipped: 0, error: "No rows with a date and an amount" };

  const dates = rows.map((r) => r.date).sort();
  const { data: existing } = await supabase
    .from("transactions")
    .select("date, amount, description, kind")
    .gte("date", dates[0])
    .lte("date", dates[dates.length - 1]);
  const seen = new Set((existing ?? []).map((t) => `${t.kind}|${t.date}|${Number(t.amount).toFixed(2)}|${t.description}`));
  const fresh = rows.filter((r) => {
    const key = `${r.kind}|${r.date}|${r.amount.toFixed(2)}|${r.description}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (fresh.length) {
    const { error } = await supabase.from("transactions").insert(fresh);
    if (error) return { added: 0, skipped: rows.length, error: error.message };
  }
  refresh();
  return { added: fresh.length, skipped: rows.length - fresh.length };
}

// ───────── layout prefs ─────────

/** Saves a page's section order and hidden sections (from the sidebar). */
export async function savePrefs(scope: "overview" | "client", order: string[], hidden: string[]) {
  const { supabase, userId } = await requireUser();
  if (scope !== "overview" && scope !== "client") return;
  const clean = (a: string[]) => a.filter((x) => typeof x === "string" && /^[a-z-]{1,30}$/.test(x)).slice(0, 30);
  const { data } = await supabase.from("businesses").select("prefs").eq("owner_id", userId).maybeSingle();
  const prefs = { ...((data?.prefs as Record<string, unknown>) ?? {}), [scope]: { order: clean(order), hidden: clean(hidden) } };
  check(await supabase.from("businesses").upsert({ owner_id: userId, prefs }, { onConflict: "owner_id" }));
  refresh();
}

// ───────── reminders (to-dos without a project) ─────────

export async function addReminder(fd: FormData) {
  const { supabase } = await requireUser();
  const title = str(fd, "title");
  if (!title) return;
  // "for": p:<project> (a private to-do on that project) or c:<client>; client_id still works on its own
  const target = str(fd, "for") ? await forTarget(supabase, str(fd, "for")) : { project_id: null, client_id: uuid(str(fd, "client_id")) };
  check(await supabase.from("tasks").insert({ title, due: optionalDate(fd, "due"), ...target, visible_to_client: false }));
  refresh();
}

// ───────── proofs ─────────

const isLink = (s: string) => /^https:\/\/[^\s]+$/i.test(s) && s.length < 2000;

/**
 * A new version for the client to approve: a link (Figma etc.) or a file already uploaded to the user's storage folder.
 * Returns what's wrong rather than throwing (thrown messages are hidden in production, so the form couldn't show them).
 */
export async function addProof(fd: FormData): Promise<{ error?: string }> {
  const { supabase, userId } = await requireUser();
  const project_id = uuid(str(fd, "project_id"));
  const url = str(fd, "url");
  const file_path = str(fd, "file_path");
  if (!project_id) return { error: "That project wasn't found" };
  if (url && !isLink(url)) return { error: "Paste a full link starting https://" };
  if (file_path && !file_path.startsWith(`${userId}/`)) return { error: "Upload the file again" };
  if (!url && !file_path) return { error: "Add a link or a file for the client to look at" };
  const { data: last } = await supabase.from("proofs").select("version").eq("project_id", project_id).order("version", { ascending: false }).limit(1).maybeSingle();
  check(
    await supabase.from("proofs").insert({
      project_id,
      version: (last?.version ?? 0) + 1,
      title: str(fd, "title").slice(0, 200),
      kind: ["design", "website", "document"].includes(str(fd, "kind")) ? str(fd, "kind") : "design",
      url: url || null,
      file_path: file_path || null,
      file_type: str(fd, "file_type").slice(0, 100) || null,
      note: str(fd, "note").slice(0, 2000),
    }),
  );
  refresh();
  return {};
}

export async function deleteProof(id: string) {
  const { supabase } = await requireUser();
  if (!uuid(id)) return;
  const { data } = await supabase.from("proofs").delete().eq("id", id).select("file_path").maybeSingle();
  if (data?.file_path) await supabase.storage.from("files").remove([data.file_path]);
  refresh();
}

// ───────── quotes ─────────

function itemsFrom(fd: FormData): { items: InvoiceItem[]; total: number } {
  const descriptions = fd.getAll("item_description").map(String);
  const quantities = fd.getAll("item_quantity").map(Number);
  const prices = fd.getAll("item_unit_price").map((v) => Number(String(v).replace(/[£,\s]/g, "")));
  const items: InvoiceItem[] = descriptions
    .map((description, i) => ({
      description: description.trim(),
      quantity: Number.isFinite(quantities[i]) ? quantities[i] : 1,
      unit_price: Number.isFinite(prices[i]) ? Math.round(prices[i] * 100) / 100 : 0,
    }))
    .filter((i) => i.description || i.unit_price);
  return { items, total: Math.round(items.reduce((s, i) => s + i.quantity * i.unit_price, 0) * 100) / 100 };
}

export async function createQuote(fd: FormData) {
  const { supabase } = await requireUser();
  const client_id = uuid(str(fd, "client_id"));
  if (!client_id) throw new Error("Choose a client");
  const project_id = uuid(str(fd, "project_id"));
  const { count } = await supabase.from("quotes").select("id", { count: "exact", head: true });
  let title = str(fd, "title") || "Quote";
  let items: InvoiceItem[] = [];
  if (project_id && fd.get("blank") !== "1") {
    const { data: p } = await supabase.from("projects").select("name, quote, pricing, items").eq("id", project_id).maybeSingle();
    if (p) {
      title = str(fd, "title") || p.name;
      items = p.pricing === "items" && (p.items as InvoiceItem[])?.length ? (p.items as InvoiceItem[]) : [{ description: p.name, quantity: 1, unit_price: Number(p.quote ?? 0) }];
    }
  }
  const quote = must(
    await supabase
      .from("quotes")
      .insert({
        client_id,
        project_id,
        number: `Q-${String((count ?? 0) + 1).padStart(4, "0")}`,
        title,
        items,
        total: items.reduce((s, i) => s + i.quantity * i.unit_price, 0),
        valid_until: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
      })
      .select("id")
      .single(),
  );
  refresh();
  redirect(`/app/quotes/${quote.id}`);
}

export async function saveQuote(fd: FormData) {
  const { supabase } = await requireUser();
  const id = uuid(str(fd, "id"));
  if (!id) return;
  const { items, total } = itemsFrom(fd);
  const deposit = Math.round(Number(str(fd, "deposit_percent")) || 0);
  check(
    await supabase
      .from("quotes")
      .update({
        title: str(fd, "title") || "Quote",
        valid_until: optionalDate(fd, "valid_until"),
        deposit_percent: Math.min(100, Math.max(0, deposit)),
        notes: str(fd, "notes"),
        items,
        total,
      })
      .eq("id", id)
      .in("status", ["draft", "sent"]),
  );
  refresh();
}

/** Draft ⇄ sent (sent quotes show on the client's page, where they accept or decline). */
export async function setQuoteStatus(fd: FormData) {
  const { supabase } = await requireUser();
  const id = uuid(str(fd, "id"));
  const status = str(fd, "status");
  if (!id || !["draft", "sent"].includes(status)) return;
  check(await supabase.from("quotes").update({ status }).eq("id", id).in("status", ["draft", "sent", "declined"]));
  refresh();
}

export async function deleteQuote(fd: FormData) {
  const { supabase } = await requireUser();
  const id = uuid(str(fd, "id"));
  if (!id) return;
  const { data } = await supabase.from("quotes").delete().eq("id", id).select("client_id").maybeSingle();
  refresh();
  redirect(data?.client_id ? `/app/clients/${data.client_id}/money` : "/app");
}

// ───────── time ─────────

const minutesSince = (iso: string) => Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 60_000));

/** Stops whatever timer is running (adds its time). */
async function stopRunning(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"]) {
  const { data: running } = await supabase.from("time_entries").select("id, minutes, running_since").not("running_since", "is", null);
  for (const r of running ?? []) {
    check(await supabase.from("time_entries").update({ minutes: r.minutes + minutesSince(r.running_since!), running_since: null }).eq("id", r.id));
  }
}

/** Start the timer on a project, or on one of its to-dos (stops any other timer first). */
export async function startTimer(projectId: string, taskId?: string) {
  const { supabase } = await requireUser();
  if (!uuid(projectId)) return;
  await stopRunning(supabase);
  check(await supabase.from("time_entries").insert({ project_id: projectId, task_id: (taskId && uuid(taskId)) || null, running_since: new Date().toISOString() }));
  refresh();
}

export async function stopTimer() {
  const { supabase } = await requireUser();
  await stopRunning(supabase);
  refresh();
}

/** "1.5" or "1.5h" (hours), "1:30" or "90m" → minutes. */
function parseDuration(s: string) {
  const t = s.trim().toLowerCase();
  let m: RegExpMatchArray | null;
  if ((m = t.match(/^(\d+):(\d{1,2})$/))) return Number(m[1]) * 60 + Number(m[2]);
  if ((m = t.match(/^(\d+(?:\.\d+)?)\s*m(?:in)?s?$/))) return Math.round(Number(m[1]));
  if ((m = t.match(/^(\d+(?:\.\d+)?)\s*h?(?:ours?|rs?)?$/))) return Math.round(Number(m[1]) * 60);
  return 0;
}

export async function addTime(fd: FormData) {
  const { supabase } = await requireUser();
  const project_id = uuid(str(fd, "project_id"));
  const minutes = parseDuration(str(fd, "duration"));
  if (!project_id || minutes <= 0 || minutes > 24 * 60) throw new Error("Enter time like 1.5 or 1:30");
  check(await supabase.from("time_entries").insert({ project_id, task_id: uuid(str(fd, "task_id")) || null, minutes, date: optionalDate(fd, "date") ?? undefined, note: str(fd, "note").slice(0, 500) }));
  refresh();
}

export async function deleteTime(id: string) {
  const { supabase } = await requireUser();
  if (!uuid(id)) return;
  check(await supabase.from("time_entries").delete().eq("id", id).is("invoice_id", null));
  refresh();
}

/** A draft invoice for the project's un-invoiced time at its hourly rate; the entries are marked as invoiced. */
export async function invoiceTime(projectId: string) {
  const { supabase, userId } = await requireUser();
  if (!uuid(projectId)) return;
  await stopRunning(supabase);
  const project = must(await supabase.from("projects").select("id, name, client_id, hourly_rate").eq("id", projectId).maybeSingle());
  const { data: entries } = await supabase.from("time_entries").select("id, date, minutes, note, task:tasks(title)").eq("project_id", projectId).is("invoice_id", null).gt("minutes", 0).order("date")
    .returns<{ id: string; date: string; minutes: number; note: string; task: { title: string } | null }[]>();
  if (!entries?.length) throw new Error("No time to invoice");
  const rate = Number(project.hourly_rate ?? 0);
  const items: InvoiceItem[] = entries.map((e) => ({
    description: `${project.name}: ${[e.task?.title, e.note].filter(Boolean).join(", ") || "time"} (${e.date.split("-").reverse().join("/")})`,
    quantity: Math.round((e.minutes / 60) * 100) / 100,
    unit_price: rate,
  }));
  const number = must(await supabase.rpc("take_invoice_number")) as string;
  const { data: business } = await supabase.from("businesses").select("payment_terms_days").eq("owner_id", userId).maybeSingle();
  const issue = new Date();
  const invoice = must(
    await supabase
      .from("invoices")
      .insert({
        number,
        client_id: project.client_id,
        project_id: project.id,
        issue_date: issue.toISOString().slice(0, 10),
        due_date: new Date(issue.getTime() + (business?.payment_terms_days ?? 14) * 86_400_000).toISOString().slice(0, 10),
        items,
        total: Math.round(items.reduce((s, i) => s + i.quantity * i.unit_price, 0) * 100) / 100,
      })
      .select("id")
      .single(),
  );
  check(await supabase.from("time_entries").update({ invoice_id: invoice.id }).in("id", entries.map((e) => e.id)));
  refresh();
  redirect(`/app/invoices/${invoice.id}`);
}

// ───────── receipts ─────────

/** Links a receipt (already uploaded to the user's storage folder) to a line, replacing any old one. */
export async function setReceipt(transactionId: string, path: string | null) {
  const { supabase, userId } = await requireUser();
  if (!uuid(transactionId) || (path && !path.startsWith(`${userId}/receipts/`))) return;
  const { data: old } = await supabase.from("transactions").select("receipt_path").eq("id", transactionId).maybeSingle();
  check(await supabase.from("transactions").update({ receipt_path: path }).eq("id", transactionId));
  if (old?.receipt_path && old.receipt_path !== path) await supabase.storage.from("files").remove([old.receipt_path]);
  refresh();
}

/** Start a timer from a project picker. */
export async function startTimerFrom(fd: FormData) {
  const id = uuid(str(fd, "project_id"));
  if (id) await startTimer(id);
}

/** Your reply on a proof (the client sees it on their proofs page). */
export async function addProofComment(fd: FormData) {
  const { supabase, userId } = await requireUser();
  const proof_id = uuid(str(fd, "proof_id"));
  const body = str(fd, "body").slice(0, 5000);
  if (!proof_id || !body) return;
  const { data: business } = await supabase.from("businesses").select("your_name, name").eq("owner_id", userId).maybeSingle();
  check(await supabase.from("proof_comments").insert({ proof_id, body, from_client: false, author: business?.your_name || business?.name || "Me" }));
  refresh();
}

/** Edit a logged time entry (time, date, note). */
export async function updateTime(fd: FormData) {
  const { supabase } = await requireUser();
  const id = uuid(str(fd, "id"));
  if (!id) return;
  const minutes = parseDuration(str(fd, "duration"));
  if (minutes <= 0 || minutes > 24 * 60) throw new Error("Enter time like 1.5 or 1:30");
  check(
    await supabase
      .from("time_entries")
      .update({ minutes, date: optionalDate(fd, "date") ?? undefined, note: str(fd, "note").slice(0, 500) })
      .eq("id", id)
      .is("running_since", null),
  );
  refresh();
}

/** A note on the running timer (what you're working on). */
export async function setRunningNote(id: string, note: string) {
  const { supabase } = await requireUser();
  if (!uuid(id)) return;
  check(await supabase.from("time_entries").update({ note: note.trim().slice(0, 500) }).eq("id", id));
  refresh();
}

/** Tax → Making Tax Digital: mark a quarterly update as sent to HMRC (or not). `key` is like "2026-q1". */
export async function setMtdSent(key: string, sent: boolean) {
  if (!/^\d{4}-q[1-4]$/.test(key)) return;
  const { supabase, userId } = await requireUser();
  const { data } = await supabase.from("businesses").select("prefs").eq("owner_id", userId).maybeSingle();
  const prefs = { ...((data?.prefs as Record<string, unknown>) ?? {}) } as { mtd_sent?: Record<string, string> };
  const marks = { ...(prefs.mtd_sent ?? {}) };
  if (sent) marks[key] = new Date().toISOString();
  else delete marks[key];
  check(await supabase.from("businesses").upsert({ owner_id: userId, prefs: { ...prefs, mtd_sent: marks } }, { onConflict: "owner_id" }));
  refresh();
}

/** The activity bell: everything up to now counts as seen. */
export async function markActivitySeen() {
  const { supabase, userId } = await requireUser();
  const { data } = await supabase.from("businesses").select("prefs").eq("owner_id", userId).maybeSingle();
  const prefs = { ...((data?.prefs as Record<string, unknown>) ?? {}), seen_at: new Date().toISOString() };
  check(await supabase.from("businesses").upsert({ owner_id: userId, prefs }, { onConflict: "owner_id" }));
  refresh();
}

/** Edit a to-do or reminder's title and date (from the diary). */
export async function updateTask(fd: FormData) {
  const { supabase } = await requireUser();
  const id = uuid(str(fd, "id"));
  const title = str(fd, "title");
  if (!id || !title) return;
  check(await supabase.from("tasks").update({ title, due: optionalDate(fd, "due") }).eq("id", id));
  refresh();
}

/** Settings → Menu: which pages show in the sidebar (and on Home), or reset to the standard menu. */
export async function saveMenu(fd: FormData) {
  const { supabase, userId } = await requireUser();
  const { data } = await supabase.from("businesses").select("prefs").eq("owner_id", userId).maybeSingle();
  const prefs = { ...((data?.prefs as Record<string, unknown>) ?? {}) } as Record<string, unknown> & { overview?: { order?: string[]; hidden?: string[] } };
  if (str(fd, "reset") === "1") delete prefs.overview;
  else {
    const shown = new Set(fd.getAll("shown").map(String));
    const all = fd.getAll("all").map(String).filter((x) => /^[a-z-]{1,30}$/.test(x));
    prefs.overview = { order: prefs.overview?.order ?? all, hidden: all.filter((x) => !shown.has(x)) };
  }
  check(await supabase.from("businesses").upsert({ owner_id: userId, prefs }, { onConflict: "owner_id" }));
  refresh();
}

/** The bell's Clear: hides everything up to now (new activity still shows). */
export async function clearActivity() {
  const { supabase, userId } = await requireUser();
  const { data } = await supabase.from("businesses").select("prefs").eq("owner_id", userId).maybeSingle();
  const now = new Date().toISOString();
  const prefs = { ...((data?.prefs as Record<string, unknown>) ?? {}), seen_at: now, cleared_at: now };
  check(await supabase.from("businesses").upsert({ owner_id: userId, prefs }, { onConflict: "owner_id" }));
  refresh();
}


/** Tick (or untick) one of the client's requested changes. */
export async function resolveChange(id: string, done: boolean) {
  const { supabase } = await requireUser();
  if (!uuid(id)) return;
  check(await supabase.from("proof_comments").update({ resolved_at: done ? new Date().toISOString() : null }).eq("id", id).eq("is_change", true));
  refresh();
}

/** Pin a project to the sidebar, or unpin it. */
export async function togglePin(projectId: string) {
  const { supabase, userId } = await requireUser();
  if (!uuid(projectId)) return;
  const { data } = await supabase.from("businesses").select("prefs").eq("owner_id", userId).maybeSingle();
  const prefs = { ...((data?.prefs as Record<string, unknown>) ?? {}) } as Record<string, unknown> & { pinned?: string[] };
  const pinned = prefs.pinned ?? [];
  prefs.pinned = pinned.includes(projectId) ? pinned.filter((p) => p !== projectId) : [...pinned, projectId].slice(-12);
  check(await supabase.from("businesses").upsert({ owner_id: userId, prefs }, { onConflict: "owner_id" }));
  refresh();
}

/** Your logo (already uploaded to your folder in the public bucket), or null to remove it. */
export async function setLogo(url: string | null) {
  const { supabase, userId } = await requireUser();
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/public/${userId}/`;
  if (url && !url.startsWith(base)) return;
  const { data } = await supabase.from("businesses").select("logo_url").eq("owner_id", userId).maybeSingle();
  check(await supabase.from("businesses").upsert({ owner_id: userId, logo_url: url }, { onConflict: "owner_id" }));
  if (data?.logo_url && data.logo_url !== url) await supabase.storage.from("public").remove([data.logo_url.slice(base.length - userId.length - 1)]);
  refresh();
}

/** "Send to client page": a draft invoice or quote becomes Sent, so it shows on the client's page. */
export async function sendToClientPage(table: "invoices" | "quotes", id: string) {
  const { supabase } = await requireUser();
  if (!uuid(id) || (table !== "invoices" && table !== "quotes")) return;
  check(await supabase.from(table).update(table === "quotes" ? { status: "sent", on_client_page: true } : { status: "sent" }).eq("id", id).eq("status", "draft"));
  refresh();
}

/** A draft quote becomes Sent without going on the client's page (you sent it yourself); the private link still opens it. */
export async function markQuoteSent(id: string) {
  const { supabase } = await requireUser();
  if (!uuid(id)) return;
  check(await supabase.from("quotes").update({ status: "sent", on_client_page: false }).eq("id", id).eq("status", "draft"));
  refresh();
}

/** Show a sent quote on the client's page, or take it off (it stays Sent). */
export async function setQuoteOnPage(id: string, on: boolean) {
  const { supabase } = await requireUser();
  if (!uuid(id)) return;
  check(await supabase.from("quotes").update({ on_client_page: on }).eq("id", id));
  refresh();
}

/** Settings → "Connect Stripe": creates your Stripe account link (first time) and sends you to Stripe to finish setting up. */
export async function connectStripe() {
  const { supabase, userId } = await requireUser();
  const { stripe, stripeReady } = await import("@/lib/stripe");
  const { siteUrl } = await import("@/lib/site");
  if (!stripeReady()) throw new Error("Card payments aren't switched on yet");
  if (!can(await planRow(supabase, userId), "card_payments")) redirect("/app/billing?limit=payments");
  const { data: biz } = await supabase.from("businesses").select("stripe_account_id, email").eq("owner_id", userId).maybeSingle();
  let account = biz?.stripe_account_id;
  if (!account) {
    const created = await stripe<{ id: string }>("accounts", { type: "standard", country: "GB", email: biz?.email || undefined });
    account = created.id;
    check(await (await import("@/lib/supabase/server")).createAdminClient().from("businesses").upsert({ owner_id: userId, stripe_account_id: account }, { onConflict: "owner_id" }));
  }
  const base = await siteUrl();
  const link = await stripe<{ url: string }>("account_links", { account, type: "account_onboarding", refresh_url: `${base}/app/settings?stripe=retry`, return_url: `${base}/app/settings?stripe=done` });
  redirect(link.url);
}

/** Back from Stripe: checks whether the account can take payments yet. */
export async function refreshStripe() {
  const { supabase, userId } = await requireUser();
  const { stripe, stripeReady } = await import("@/lib/stripe");
  if (!stripeReady()) return;
  const { data: biz } = await supabase.from("businesses").select("stripe_account_id").eq("owner_id", userId).maybeSingle();
  if (!biz?.stripe_account_id) return;
  const acct = await stripe<{ charges_enabled: boolean }>(`accounts/${biz.stripe_account_id}`, {}, { method: "GET" });
  check(await (await import("@/lib/supabase/server")).createAdminClient().from("businesses").update({ stripe_ready: acct.charges_enabled }).eq("owner_id", userId));
  refresh();
}

/** A new private calendar-feed address (the old one stops working). */
export async function newCalendarLink() {
  const { supabase, userId } = await requireUser();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  check(await supabase.from("businesses").upsert({ owner_id: userId, calendar_token: token }, { onConflict: "owner_id" }));
  refresh();
}

/** Account → Connections: switches that save as soon as they're flipped (emailing clients, overdue reminders). */
export async function setEmailSwitch(name: "email_on" | "email_chasers" | "tips_email", on: boolean) {
  if (name !== "email_on" && name !== "email_chasers" && name !== "tips_email") throw new Error("Unknown setting");
  const { supabase, userId } = await requireUser();
  check(await supabase.from("businesses").upsert({ owner_id: userId, [name]: on }, { onConflict: "owner_id" }));
  refresh();
}

/** Days after the due date that overdue reminders go out, e.g. "3, 10, 30" (1–365, up to 6). */
export async function setChaserDays(_: unknown, fd: FormData): Promise<{ ok?: boolean; error?: string }> {
  const days = [...new Set(String(fd.get("days") ?? "").split(/[^0-9]+/).filter(Boolean).map(Number))].sort((a, b) => a - b);
  if (!days.length || days.length > 6 || days.some((d) => d < 1 || d > 365)) return { error: "Enter 1 to 6 numbers of days, each between 1 and 365." };
  const { supabase, userId } = await requireUser();
  check(await supabase.from("businesses").upsert({ owner_id: userId, chaser_days: days }, { onConflict: "owner_id" }));
  refresh();
  return { ok: true };
}

/** The bell's contents, fetched by the browser after the page has loaded (keeps 9 queries off every page). */
export async function getActivity() {
  const { supabase, userId } = await requireUser();
  const { loadActivity } = await import("@/lib/activity");
  const [activity, { data }] = await Promise.all([loadActivity(supabase), supabase.from("businesses").select("prefs").eq("owner_id", userId).maybeSingle()]);
  const prefs = (data?.prefs ?? {}) as { seen_at?: string; cleared_at?: string };
  return { items: activity.items, due: activity.due, seenAt: prefs.seen_at ?? null, clearedAt: prefs.cleared_at ?? null };
}

// ───────── recurring invoices ─────────

/** Make an invoice repeat (it becomes the template; copies are made on the next date and every period after). */
export async function setRepeat(fd: FormData) {
  const { supabase, userId } = await requireUser();
  const id = uuid(str(fd, "id"));
  if (!id) return;
  const repeat = str(fd, "repeat");
  if (repeat !== "none" && !can(await planRow(supabase, userId), "recurring")) redirect("/app/billing?limit=recurring");
  const valid = ["none", "weekly", "monthly", "quarterly", "yearly"].includes(repeat) ? repeat : "none";
  check(
    await supabase
      .from("invoices")
      .update(
        valid === "none"
          ? { repeat: "none", repeat_next: null, repeat_until: null, repeat_email: false }
          : { repeat: valid, repeat_next: optionalDate(fd, "repeat_next"), repeat_until: optionalDate(fd, "repeat_until"), repeat_email: fd.get("repeat_email") === "on" },
      )
      .eq("id", id),
  );
  refresh();
}

// ───────── late-payment interest ─────────

/** Adds statutory interest and the fixed compensation to an overdue invoice (once). */
export async function addLateFee(id: string) {
  const { supabase, userId } = await requireUser();
  if (!uuid(id)) return;
  if (!can(await planRow(supabase, userId), "late_fees")) redirect("/app/billing?limit=latefees");
  const { lateFee } = await import("@/lib/latefee");
  const { data: inv } = await supabase.from("invoices").select("items, total, due_date, status, late_fee_added").eq("id", id).maybeSingle();
  if (!inv || inv.status !== "sent" || inv.late_fee_added) return;
  const base = Number(inv.total);
  const f = lateFee(base, inv.due_date);
  if (f.days <= 0) return;
  const items = [
    ...(inv.items as InvoiceItem[]),
    { description: `Late payment interest: ${f.rate}% a year on £${base.toFixed(2)} for ${f.days} days (Late Payment of Commercial Debts Act)`, quantity: 1, unit_price: f.interest },
    { description: "Fixed late payment compensation", quantity: 1, unit_price: f.fixed },
  ];
  check(await supabase.from("invoices").update({ items, total: Math.round((base + f.total) * 100) / 100, late_fee_added: true }).eq("id", id));
  refresh();
}

// ───────── storage ─────────

/** Space used and allowed (bytes), checked before every upload. */
export async function storageAllowance() {
  const { supabase, userId } = await requireUser();
  const { currentPlan, STORAGE_LIMIT } = await import("@/lib/plans");
  const [{ data: used }, row] = await Promise.all([supabase.rpc("storage_used", { owner: userId }), planRow(supabase, userId)]);
  return { used: Number(used ?? 0), limit: STORAGE_LIMIT[currentPlan(row)] };
}

// ───────── white label ─────────

async function whiteLabelOwner() {
  const { supabase, userId } = await requireUser();
  if (!can(await planRow(supabase, userId), "white_label")) redirect("/app/billing?limit=whitelabel");
  const { createAdminClient } = await import("@/lib/supabase/server");
  return { userId, admin: createAdminClient() };
}

export async function startSendDomainAction(fd: FormData) {
  const { userId, admin } = await whiteLabelOwner();
  const { startSendDomain } = await import("@/lib/whitelabel");
  await startSendDomain(admin, userId, str(fd, "domain"), str(fd, "from").toLowerCase() || "invoices");
  refresh();
}

export async function checkSendDomainAction() {
  const { userId, admin } = await whiteLabelOwner();
  const { checkSendDomain } = await import("@/lib/whitelabel");
  const { data } = await admin.from("businesses").select("send_domain_id").eq("owner_id", userId).maybeSingle();
  if (data?.send_domain_id) await checkSendDomain(admin, userId, data.send_domain_id);
  refresh();
}

export async function removeSendDomainAction() {
  const { userId, admin } = await whiteLabelOwner();
  const { removeSendDomain } = await import("@/lib/whitelabel");
  const { data } = await admin.from("businesses").select("send_domain_id").eq("owner_id", userId).maybeSingle();
  await removeSendDomain(admin, userId, data?.send_domain_id ?? null);
  refresh();
}

export async function startPortalDomainAction(fd: FormData) {
  const { userId, admin } = await whiteLabelOwner();
  const { startPortalDomain } = await import("@/lib/whitelabel");
  await startPortalDomain(admin, userId, str(fd, "host"));
  refresh();
}

export async function checkPortalDomainAction() {
  const { userId, admin } = await whiteLabelOwner();
  const { checkPortalDomain } = await import("@/lib/whitelabel");
  const { data } = await admin.from("businesses").select("portal_domain").eq("owner_id", userId).maybeSingle();
  if (data?.portal_domain) await checkPortalDomain(admin, userId, data.portal_domain);
  refresh();
}

export async function removePortalDomainAction() {
  const { userId, admin } = await whiteLabelOwner();
  const { removePortalDomain } = await import("@/lib/whitelabel");
  const { data } = await admin.from("businesses").select("portal_domain").eq("owner_id", userId).maybeSingle();
  await removePortalDomain(admin, userId, data?.portal_domain ?? null);
  refresh();
}

/** The client said yes (or no) by phone, email or in person: record it as if they'd pressed the button on the link. */
export async function markQuoteResponse(id: string, decision: "accepted" | "declined") {
  const { supabase } = await requireUser();
  if (!uuid(id) || (decision !== "accepted" && decision !== "declined")) return;
  // your own quote (row-level security), still open
  const { data: quote } = await supabase.from("quotes").select("id, client_id, status").eq("id", id).in("status", ["draft", "sent"]).maybeSingle();
  if (!quote) return;
  const { data: client } = await supabase.from("clients").select("name, contact_name").eq("id", quote.client_id).maybeSingle();
  if (quote.status === "draft") check(await supabase.from("quotes").update({ status: "sent", on_client_page: false }).eq("id", id).eq("status", "draft"));
  const { respondToQuote } = await import("@/lib/quotes");
  await respondToQuote(quote.id, quote.client_id, decision, `${client?.contact_name || client?.name || "The client"} (marked by you)`);
  refresh();
}

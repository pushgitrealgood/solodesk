"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hashPin, isValidPin } from "@/lib/portal";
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
  const { supabase } = await requireUser();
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
  redirect("/app");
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
  };
}

export async function createProject(fd: FormData) {
  const { supabase } = await requireUser();
  const fields = projectFields(fd);
  if (!fields.name) throw new Error("Give the project a name");
  check(await supabase.from("projects").insert({ ...fields, shared: true }));
  refresh();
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
  check(await supabase.from("tasks").update({ done }).eq("id", id));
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
  if (project_id) {
    const { data: project } = await supabase.from("projects").select("name, quote").eq("id", project_id).maybeSingle();
    if (project) items = [{ description: project.name, quantity: 1, unit_price: Number(project.quote ?? 0) }];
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
  redirect(data?.client_id ? `/app/clients/${data.client_id}` : "/app#invoices");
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

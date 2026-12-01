"use server";

import { revalidatePath } from "next/cache";
import { getPortalClient, isUnlocked, lockPortal, tryPin } from "@/lib/portal";
import { createAdminClient } from "@/lib/supabase/server";

export interface UnlockState {
  error?: string;
}

export async function unlock(_prev: UnlockState | null, fd: FormData): Promise<UnlockState> {
  const key = String(fd.get("key") ?? "");
  const client = await getPortalClient(key);
  if (!client) return { error: "This link isn't active." };
  const result = await tryPin(client, String(fd.get("pin") ?? "").trim());
  revalidatePath(`/p/${key}`);
  if (result === "locked") return { error: "Too many wrong PINs. Try again later." };
  if (result === "wrong") return { error: "That PIN isn't right." };
  return {};
}

export async function lock(key: string) {
  const client = await getPortalClient(key);
  if (client) await lockPortal(client);
  revalidatePath(`/p/${key}`);
}

/** The unlocked client and a shared project of theirs, or null. */
async function sharedProject(key: string, projectId: string) {
  const client = await getPortalClient(key);
  if (!client || !(await isUnlocked(client)) || !/^[0-9a-f-]{36}$/.test(projectId)) return null;
  const { data: project } = await createAdminClient()
    .from("projects")
    .select("id, owner_id")
    .eq("id", projectId)
    .eq("client_id", client.id)
    .eq("shared", true)
    .maybeSingle();
  return project ? { client, project } : null;
}

export async function clientMessage(key: string, projectId: string, fd: FormData) {
  const access = await sharedProject(key, projectId);
  const body = String(fd.get("body") ?? "").trim().slice(0, 5000);
  if (!access || !body) return;
  await createAdminClient()
    .from("messages")
    .insert({
      owner_id: access.project.owner_id,
      project_id: projectId,
      from_client: true,
      author: access.client.contact_name || access.client.name,
      body,
    });
  revalidatePath(`/p/${key}`);
}

/** Clients can tick off only the things asked of them. */
export async function clientToggleTask(key: string, projectId: string, taskId: string, done: boolean) {
  const access = await sharedProject(key, projectId);
  if (!access || !/^[0-9a-f-]{36}$/.test(taskId)) return;
  await createAdminClient().from("tasks").update({ done, done_at: done ? new Date().toISOString() : null }).eq("id", taskId).eq("project_id", projectId).eq("for_client", true);
  revalidatePath(`/p/${key}`);
}

const isId = (s: string) => /^[0-9a-f-]{36}$/.test(s);

/** The client approves a proof or asks for changes (shown in the proof conversation). */
export async function respondProof(key: string, proofId: string, decision: "approved" | "changes", fd: FormData) {
  const client = await getPortalClient(key);
  if (!client || !(await isUnlocked(client)) || !isId(proofId)) return;
  const db = createAdminClient();
  const { data: proof } = await db.from("proofs").select("id, version, title, status, project_id, owner_id, projects!inner(client_id, shared)").eq("id", proofId).maybeSingle();
  const project = proof?.projects as unknown as { client_id: string; shared: boolean } | undefined;
  if (!proof || !project || project.client_id !== client.id || !project.shared || proof.status !== "waiting") return;
  if (decision !== "approved" && decision !== "changes") return;
  const comment = String(fd.get("comment") ?? "").trim().slice(0, 5000);
  const name = String(fd.get("name") ?? "").trim().slice(0, 100) || client.contact_name || client.name;
  await db.from("proofs").update({ status: decision, client_comment: comment, responded_by: name, responded_at: new Date().toISOString() }).eq("id", proofId);
  // each line of a change request becomes a checklist item the designer ticks off
  if (decision === "changes" && comment) {
    const lines = comment
      .split(/\r?\n/)
      .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
      .filter(Boolean)
      .slice(0, 50);
    if (lines.length)
      await db.from("proof_comments").insert(lines.map((body) => ({ owner_id: proof.owner_id, proof_id: proofId, from_client: true, author: name, body, is_change: true })));
  }
  revalidatePath(`/p/${key}`, "layout");
  revalidatePath("/app", "layout");
}

/** The client accepts or declines a sent quote. Accepting starts the project and, with a deposit, sends the deposit invoice. */
export async function respondQuote(key: string, quoteId: string, fd: FormData) {
  const client = await getPortalClient(key);
  if (!client || !(await isUnlocked(client)) || !isId(quoteId)) return;
  const db = createAdminClient();
  const { data: quote } = await db.from("quotes").select("*").eq("id", quoteId).eq("client_id", client.id).eq("status", "sent").maybeSingle();
  if (!quote) return;
  const decision = String(fd.get("decision") ?? "");
  const name = String(fd.get("name") ?? "").trim().slice(0, 100) || client.contact_name || client.name;
  if (decision === "declined") {
    await db.from("quotes").update({ status: "declined", accepted_by: name, responded_at: new Date().toISOString() }).eq("id", quoteId);
    revalidatePath(`/p/${key}`);
    revalidatePath("/app", "layout");
    return;
  }
  if (decision !== "accepted") return;
  const owner = quote.owner_id as string;
  const total = Number(quote.total);

  // the project: the quote's own, or a new one
  let projectId = quote.project_id as string | null;
  if (projectId) {
    await db.from("projects").update({ status: "active", quote: total }).eq("id", projectId).eq("owner_id", owner);
  } else {
    const { data: p } = await db.from("projects").insert({ owner_id: owner, client_id: client.id, name: quote.title, status: "active", quote: total, shared: true }).select("id").single();
    projectId = p?.id ?? null;
  }
  await db.from("quotes").update({ status: "accepted", accepted_by: name, responded_at: new Date().toISOString(), project_id: projectId }).eq("id", quoteId);

  if (projectId) {
    await db.from("messages").insert({ owner_id: owner, project_id: projectId, from_client: true, author: name, body: `✓ Accepted quote ${quote.number} (£${total.toFixed(2)}).` });
  }
  if (quote.deposit_percent > 0 && total > 0) {
    const { data: number } = await db.rpc("take_invoice_number_for", { owner });
    const { data: biz } = await db.from("businesses").select("payment_terms_days").eq("owner_id", owner).maybeSingle();
    const amount = Math.round(total * quote.deposit_percent) / 100;
    const issue = new Date();
    if (number) {
      await db.from("invoices").insert({
        owner_id: owner,
        client_id: client.id,
        project_id: projectId,
        number,
        status: "sent",
        issue_date: issue.toISOString().slice(0, 10),
        due_date: new Date(issue.getTime() + (biz?.payment_terms_days ?? 14) * 86_400_000).toISOString().slice(0, 10),
        items: [{ description: `Deposit (${quote.deposit_percent}%) for ${quote.title}, quote ${quote.number}`, quantity: 1, unit_price: amount }],
        total: amount,
      });
    }
  }
  revalidatePath(`/p/${key}`);
  revalidatePath("/app", "layout");
}

/** The client comments on a proof without approving or asking for changes. */
export async function clientProofComment(key: string, proofId: string, fd: FormData) {
  const client = await getPortalClient(key);
  if (!client || !(await isUnlocked(client)) || !isId(proofId)) return;
  const db = createAdminClient();
  const { data: proof } = await db.from("proofs").select("id, owner_id, project_id, projects!inner(client_id, shared)").eq("id", proofId).maybeSingle();
  const project = proof?.projects as unknown as { client_id: string; shared: boolean } | undefined;
  const body = String(fd.get("comment") ?? fd.get("body") ?? "").trim().slice(0, 5000);
  if (!proof || !project || project.client_id !== client.id || !project.shared || !body) return;
  await db.from("proof_comments").insert({ owner_id: proof.owner_id, proof_id: proofId, from_client: true, author: client.contact_name || client.name, body });
  revalidatePath(`/p/${key}`, "layout");
  revalidatePath("/app", "layout");
}

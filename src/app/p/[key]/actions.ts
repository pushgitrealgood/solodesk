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
  await createAdminClient().from("tasks").update({ done }).eq("id", taskId).eq("project_id", projectId).eq("for_client", true);
  revalidatePath(`/p/${key}`);
}

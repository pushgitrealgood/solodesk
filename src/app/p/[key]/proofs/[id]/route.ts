import { NextResponse } from "next/server";
import { getPortalClient, isUnlocked } from "@/lib/portal";
import { createAdminClient } from "@/lib/supabase/server";

/** A proof file for the client (behind their PIN), through a short-lived link. */
export async function GET(_request: Request, { params }: RouteContext<"/p/[key]/proofs/[id]">) {
  const { key, id } = await params;
  const client = await getPortalClient(key);
  const notFound = new NextResponse("Not found", { status: 404 });
  if (!client || !(await isUnlocked(client)) || !/^[0-9a-f-]{36}$/.test(id)) return notFound;
  const db = createAdminClient();
  const { data: proof } = await db.from("proofs").select("file_path, projects!inner(client_id, shared)").eq("id", id).maybeSingle();
  const project = proof?.projects as unknown as { client_id: string; shared: boolean } | undefined;
  if (!proof?.file_path || project?.client_id !== client.id || !project.shared) return notFound;
  const { data } = await db.storage.from("files").createSignedUrl(proof.file_path, 300);
  return data?.signedUrl ? NextResponse.redirect(data.signedUrl) : notFound;
}

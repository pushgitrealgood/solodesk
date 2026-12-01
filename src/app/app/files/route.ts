import { NextResponse, type NextRequest } from "next/server";
import { createClient, getUserId } from "@/lib/supabase/server";

/** Opens one of the signed-in user's own files (receipt or proof) through a short-lived link. */
export async function GET(request: NextRequest) {
  const userId = await getUserId();
  const path = request.nextUrl.searchParams.get("path") ?? "";
  if (!userId || !path.startsWith(`${userId}/`) || path.includes("..")) return new NextResponse("Not found", { status: 404 });
  const supabase = await createClient();
  const { data } = await supabase.storage.from("files").createSignedUrl(path, 300);
  if (!data?.signedUrl) return new NextResponse("Not found", { status: 404 });
  return NextResponse.redirect(data.signedUrl);
}

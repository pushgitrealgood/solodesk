import { BrandScope } from "@/lib/brand";
import { createAdminClient } from "@/lib/supabase/server";

export default async function PortalLayout({ children, params }: LayoutProps<"/p/[key]">) {
  const { key } = await params;
  const { data } = /^[a-f0-9]{32}$/.test(key) ? await createAdminClient().from("clients").select("owner_id").eq("portal_key", key).maybeSingle() : { data: null };
  return <BrandScope owner={data?.owner_id}>{children}</BrandScope>;
}

import { BrandScope } from "@/lib/brand";
import { createAdminClient } from "@/lib/supabase/server";

export default async function SharedInvoiceLayout({ children, params }: LayoutProps<"/i/[token]">) {
  const { token } = await params;
  const { data } = /^[a-f0-9]{32}$/.test(token) ? await createAdminClient().from("invoices").select("owner_id").eq("share_token", token).maybeSingle() : { data: null };
  return <BrandScope owner={data?.owner_id}>{children}</BrandScope>;
}

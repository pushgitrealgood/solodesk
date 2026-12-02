import "server-only";
import type { CSSProperties, ReactNode } from "react";
import { can } from "./plans";
import { createAdminClient } from "./supabase/server";

/** Wraps client-facing pages in the business's brand colour (Pro), by overriding the theme colour. */
export async function BrandScope({ owner, children }: { owner: string | null | undefined; children: ReactNode }) {
  if (!owner) return <>{children}</>;
  const { data: b } = await createAdminClient().from("businesses").select("brand_color, plan, plan_status").eq("owner_id", owner).maybeSingle();
  const color = can(b, "white_label") && b?.brand_color && b.brand_color.toLowerCase() !== "#e8590c" ? b.brand_color : null;
  if (!color) return <>{children}</>;
  return <div style={{ "--color-brand": color, "--color-brand-soft": `color-mix(in srgb, ${color} 12%, white)` } as CSSProperties}>{children}</div>;
}

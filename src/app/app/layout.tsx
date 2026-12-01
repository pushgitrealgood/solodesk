import Link from "next/link";
import { AppNav } from "@/components/AppNav";
import { requireUser } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const { supabase, userId } = await requireUser();
  const { data: business } = await supabase.from("businesses").select("name").eq("owner_id", userId).maybeSingle();
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16">
      <header className="no-print flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
        <Link href="/app" className="text-lg font-extrabold tracking-tight">
          Solo<span className="text-brand">Desk</span>
        </Link>
        <div className="order-3 w-full sm:order-none sm:w-auto sm:flex-1">
          <AppNav />
        </div>
        <div className="ml-auto flex items-center gap-2 text-sm sm:ml-0">
          <Link href="/app/settings" className="max-w-40 truncate font-medium text-muted hover:text-ink">
            {business?.name || "Settings"}
          </Link>
          <form action={signOut}>
            <button className="text-muted hover:text-ink">Sign out</button>
          </form>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}

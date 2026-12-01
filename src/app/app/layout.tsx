import Link from "next/link";
import { AppNav, Icon, type NavClient } from "@/components/AppNav";
import { Logo } from "@/components/Logo";
import { requireUser } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const { supabase, userId } = await requireUser();
  const [{ data: business }, { data: clients }, { data: unpaid }] = await Promise.all([
    supabase.from("businesses").select("name").eq("owner_id", userId).maybeSingle(),
    supabase.from("clients").select("id, name, status").order("name"),
    supabase.from("invoices").select("client_id, total").eq("status", "sent"),
  ]);
  const nav: NavClient[] = (clients ?? []).map((c) => ({
    ...c,
    owed: (unpaid ?? []).filter((i) => i.client_id === c.id).reduce((s, i) => s + Number(i.total), 0),
  }));
  return (
    <div className="min-h-screen md:flex">
      <aside className="no-print flex max-h-[50vh] flex-col border-b border-line bg-paper px-3 py-3 md:sticky md:top-0 md:h-screen md:max-h-none md:w-60 md:shrink-0 md:border-r md:border-b-0 md:py-4">
        <div className="mb-4 px-2.5">
          <Logo href="/app" />
        </div>
        <AppNav clients={nav} />
        <div className="mt-3 border-t border-line pt-3">
          <Link href="/app/settings" className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-muted hover:bg-white/70 hover:text-ink">
            <Icon name="settings" />
            <span className="truncate">{business?.name || "Your business"}</span>
          </Link>
          <form action={signOut}>
            <button className="w-full rounded-md py-1 pl-9 text-left text-xs text-muted hover:text-ink">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-5 md:px-8 md:py-6">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}

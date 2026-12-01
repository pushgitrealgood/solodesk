import Link from "next/link";
import { AppNav, Icon, type NavClient } from "@/components/AppNav";
import { Logo } from "@/components/Logo";
import { Timer } from "@/components/Timer";
import { arrange, CLIENT_SECTIONS, OVERVIEW_SECTIONS } from "@/lib/sections";
import type { Business } from "@/lib/types";
import { Shell } from "@/components/Shell";
import { requireUser } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const { supabase, userId } = await requireUser();
  const [{ data: business }, { data: clients }, { data: unpaid }, { data: running }] = await Promise.all([
    supabase.from("businesses").select("name, prefs").eq("owner_id", userId).maybeSingle<Pick<Business, "name" | "prefs">>(),
    supabase.from("clients").select("id, name, status").order("name"),
    supabase.from("invoices").select("client_id, total").eq("status", "sent"),
    supabase.from("time_entries").select("project_id, minutes, running_since, projects(name, client_id)").not("running_since", "is", null).limit(1).maybeSingle(),
  ]);
  const overview = arrange(OVERVIEW_SECTIONS, business?.prefs?.overview);
  const clientLayout = arrange(CLIENT_SECTIONS, business?.prefs?.client);
  const timing = running as { project_id: string; minutes: number; running_since: string; projects: { name: string; client_id: string | null } | null } | null;
  const nav: NavClient[] = (clients ?? []).map((c) => ({
    ...c,
    owed: (unpaid ?? []).filter((i) => i.client_id === c.id).reduce((s, i) => s + Number(i.total), 0),
  }));
  return (
    <Shell
      sidebar={
        <>
          <div className="mb-4 px-2.5">
            <Logo href="/app" />
          </div>
          {timing && (
            <div className="mb-3 space-y-1 rounded-md border border-go/30 bg-white p-2">
              <Timer projectId={timing.project_id} runningSince={timing.running_since} baseMinutes={timing.minutes} />
              {timing.projects && (
                <Link href={timing.projects.client_id ? `/app/clients/${timing.projects.client_id}#p-${timing.project_id}` : "/app#time"} className="block truncate px-1 text-xs text-muted hover:text-ink">
                  {timing.projects.name}
                </Link>
              )}
            </div>
          )}
          <AppNav
            clients={nav}
            overview={{ sections: overview.all, hidden: [...overview.hiddenIds] }}
            client={{ sections: clientLayout.all, hidden: [...clientLayout.hiddenIds] }}
          />
          <div className="mt-3 border-t border-line pt-3">
            <Link href="/app/settings" className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-muted hover:bg-white/70 hover:text-ink md:py-1.5">
              <Icon name="settings" />
              <span className="truncate">{business?.name || "Your business"}</span>
            </Link>
            <form action={signOut}>
              <button className="w-full rounded-md py-1 pl-9 text-left text-xs text-muted hover:text-ink">Sign out</button>
            </form>
          </div>
        </>
      }
    >
      {children}
    </Shell>
  );
}

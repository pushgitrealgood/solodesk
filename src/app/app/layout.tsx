import Link from "next/link";
import { AppNav } from "@/components/AppNav";
import { Bell } from "@/components/Bell";
import { BusinessMark } from "@/components/BusinessMark";
import { Logo } from "@/components/Logo";
import { loadActivity } from "@/lib/activity";
import { Timer } from "@/components/Timer";
import { arrange, OVERVIEW_SECTIONS } from "@/lib/sections";
import type { Business } from "@/lib/types";
import { Shell } from "@/components/Shell";
import { requireUser } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const { supabase, userId } = await requireUser();
  const [{ data: business }, { data: running }] = await Promise.all([
    supabase.from("businesses").select("name, prefs, logo_url").eq("owner_id", userId).maybeSingle<Pick<Business, "name" | "prefs" | "logo_url">>(),
    supabase.from("time_entries").select("project_id, minutes, running_since, projects(name, client_id)").not("running_since", "is", null).limit(1).maybeSingle(),
  ]);
  const overview = arrange(OVERVIEW_SECTIONS, business?.prefs?.overview);
  const pinIds = business?.prefs?.pinned ?? [];
  const { data: pinRows } = pinIds.length
    ? await supabase.from("projects").select("id, name, clients(name)").in("id", pinIds)
    : { data: [] as { id: string; name: string; clients: unknown }[] };
  const pinned = pinIds
    .map((id) => pinRows?.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => !!p)
    .map((p) => ({ id: p.id, name: p.name, client: (p.clients as { name: string } | null)?.name ?? "" }));
  const activity = await loadActivity(supabase);
  const bell = <Bell items={activity.items} due={activity.due} seenAt={business?.prefs?.seen_at ?? null} clearedAt={business?.prefs?.cleared_at ?? null} />;
  const timing = running as { project_id: string; minutes: number; running_since: string; projects: { name: string; client_id: string | null } | null } | null;
  return (
    <Shell
      bell={bell}
      sidebar={
        <>
          <div className="mb-4 flex items-center justify-between pr-9 pl-2.5 md:pr-0">
            <Logo href="/app" />
            <span className="hidden md:block">{bell}</span>
          </div>
          {timing && (
            <div className="mb-3 space-y-1 rounded-md border border-go/30 bg-white p-2">
              <Timer projectId={timing.project_id} runningSince={timing.running_since} baseMinutes={timing.minutes} />
              {timing.projects && (
                <Link href={timing.projects.client_id ? `/app/projects/${timing.project_id}?tab=time` : "/app/time"} className="block truncate px-1 text-xs text-muted hover:text-ink">
                  {timing.projects.name}
                </Link>
              )}
            </div>
          )}
          <AppNav overview={{ sections: overview.all, hidden: [...overview.hiddenIds] }} pinned={pinned} />
          <div className="mt-3 border-t border-line pt-3">
            <Link href="/app/settings" className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-muted hover:bg-white/70 hover:text-ink md:py-1.5">
              <BusinessMark url={business?.logo_url} name={business?.name || "Your business"} />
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

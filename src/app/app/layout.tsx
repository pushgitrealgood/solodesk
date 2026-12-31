import Link from "next/link";
import { AppNav } from "@/components/AppNav";
import { AccountLink } from "@/components/AccountLink";
import { Bell } from "@/components/Bell";
import { BusinessMark } from "@/components/BusinessMark";
import { Logo } from "@/components/Logo";
import { Timer } from "@/components/Timer";
import { arrange, OVERVIEW_SECTIONS } from "@/lib/sections";
import type { Business } from "@/lib/types";
import { Shell } from "@/components/Shell";
import { TrackOnLoad } from "@/components/Analytics";
import { ToolInvoiceImport } from "@/components/ToolInvoiceImport";
import { requireUser } from "@/lib/supabase/server";

// the app itself is private: never indexed
export const metadata = { robots: { index: false, follow: false } };

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const { supabase, userId } = await requireUser();
  const [, { data: business }, { data: running }] = await Promise.all([
    // this account uses DeskPop (the finance apps share sign-in; DeskPop's emails only go to DeskPop users)
    supabase.from("suite_app_users").upsert({ user_id: userId, app: "deskpop" }, { onConflict: "user_id,app", ignoreDuplicates: true }).then(() => ({ data: null })),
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
  const bell = <Bell />;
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
            <AccountLink>
              <BusinessMark url={business?.logo_url} name={business?.name || "Your business"} />
              <span className="truncate">{business?.name || "Your business"}</span>
            </AccountLink>
          </div>
        </>
      }
    >
      <TrackOnLoad event="sign_up" param="welcome" />
      <ToolInvoiceImport />
      {children}
    </Shell>
  );
}

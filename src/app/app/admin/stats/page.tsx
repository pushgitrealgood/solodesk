import Link from "next/link";
import { notFound } from "next/navigation";
import { date } from "@/lib/format";
import { isAdmin } from "@/lib/referrals";
import { createAdminClient, requireUser } from "@/lib/supabase/server";

export const metadata = { title: "Stats" };
export const dynamic = "force-dynamic";

/** DeskPop tables that count as using the app, with the label shown for each. All have owner_id. */
const USAGE = [
  ["clients", "Clients"],
  ["projects", "Projects"],
  ["tasks", "Tasks"],
  ["time_entries", "Time"],
  ["quotes", "Quotes"],
  ["invoices", "Invoices"],
  ["transactions", "Money"],
  ["proofs", "Proofs"],
  ["messages", "Messages"],
] as const;

type AuthUser = { id: string; email?: string; created_at: string; email_confirmed_at?: string | null; last_sign_in_at?: string | null };
type Business = { owner_id: string; name: string | null; plan: string; plan_status: string; created_at: string };

const DAY = 86_400_000;

/** Every account (auth pages through 1,000 at a time). */
async function allUsers(db: ReturnType<typeof createAdminClient>) {
  const users: AuthUser[] = [];
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    users.push(...(data.users as AuthUser[]));
    if (data.users.length < 1000) break;
  }
  return users;
}

/** owner_id of every row in a table, paged so big tables aren't cut off at the API's row limit. */
async function owners(db: ReturnType<typeof createAdminClient>, table: string) {
  const ids: string[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select("owner_id").range(from, from + 999);
    if (error) return ids;
    ids.push(...data.map((r) => r.owner_id as string));
    if (data.length < 1000) return ids;
  }
}

/** When the figures were read (kept out of render so the page stays pure). */
const loadedAt = async () => Date.now();

/**
 * Admin only (ADMIN_USER_IDS): sign-ups across the suite (confirmed apart from unconfirmed, which are mostly
 * bots), which apps people use, DeskPop plans, and how much each DeskPop account has put in.
 */
export default async function StatsAdmin() {
  const { userId } = await requireUser();
  if (!isAdmin(userId)) notFound();
  const db = createAdminClient();

  const [now, users, { data: businesses }, { data: appRows }, ...ownerLists] = await Promise.all([
    loadedAt(),
    allUsers(db),
    db.from("businesses").select("owner_id, name, plan, plan_status, created_at").returns<Business[]>(),
    db.from("suite_app_users").select("user_id, app"),
    ...USAGE.map(([t]) => owners(db, t)),
  ]);

  const since = (iso: string | null | undefined, days: number) => !!iso && now - new Date(iso).getTime() < days * DAY;
  const confirmed = users.filter((u) => u.email_confirmed_at);
  const unconfirmed = users.length - confirmed.length;
  const tiles = [
    { label: "Confirmed accounts", value: confirmed.length, sub: `${confirmed.filter((u) => since(u.created_at, 7)).length} in the last 7 days` },
    { label: "Signed in, last 7 days", value: users.filter((u) => since(u.last_sign_in_at, 7)).length, sub: `${users.filter((u) => since(u.last_sign_in_at, 30)).length} in the last 30 days` },
    { label: "DeskPop businesses", value: (businesses ?? []).length, sub: `${(businesses ?? []).filter((b) => b.plan !== "free").length} on a paid plan` },
    { label: "Unconfirmed sign-ups", value: unconfirmed, sub: "never confirmed their email – mostly bots" },
  ];

  // sign-ups per day, last 14 days (London dates)
  const day = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Europe/London" });
  const days = Array.from({ length: 14 }, (_, i) => day(new Date(now - i * DAY).toISOString()));
  const perDay = new Map(days.map((d) => [d, { all: 0, ok: 0 }]));
  for (const u of users) {
    const c = perDay.get(day(u.created_at));
    if (c) {
      c.all++;
      if (u.email_confirmed_at) c.ok++;
    }
  }

  const apps = new Map<string, number>();
  for (const r of appRows ?? []) apps.set(r.app as string, (apps.get(r.app as string) ?? 0) + 1);
  const plans = new Map<string, number>();
  for (const b of businesses ?? []) {
    const k = b.plan === "free" ? "Free" : `${b.plan[0].toUpperCase()}${b.plan.slice(1)} (${b.plan_status})`;
    plans.set(k, (plans.get(k) ?? 0) + 1);
  }

  // rows per owner per table
  const counts = USAGE.map((_, i) => {
    const m = new Map<string, number>();
    for (const id of ownerLists[i]) m.set(id, (m.get(id) ?? 0) + 1);
    return m;
  });
  const byId = new Map(users.map((u) => [u.id, u]));
  const rows = (businesses ?? [])
    .map((b) => {
      const n = counts.map((m) => m.get(b.owner_id) ?? 0);
      return { b, u: byId.get(b.owner_id), n, total: n.reduce((a, c) => a + c, 0) };
    })
    .sort((a, z) => z.total - a.total);
  const totals = ownerLists.map((l) => l.length);

  return (
    <div className="max-w-6xl space-y-8">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="h1">Stats</h1>
        <Link href="/app/admin/referrals" className="text-sm text-muted hover:underline">
          Referrals
        </Link>
      </div>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded border border-line p-4">
            <p className="text-sm text-muted">{t.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{t.value}</p>
            <p className="mt-1 text-xs text-muted">{t.sub}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-8 md:grid-cols-3">
        <section className="space-y-3">
          <h2 className="text-base font-semibold">Sign-ups, last 14 days</h2>
          <table className="w-full text-sm">
            <thead className="text-left text-muted">
              <tr>
                <th className="py-1 pr-3 font-normal">Day</th>
                <th className="py-1 pr-3 text-right font-normal">Confirmed</th>
                <th className="py-1 text-right font-normal">Unconfirmed</th>
              </tr>
            </thead>
            <tbody>
              {days.map((d) => {
                const c = perDay.get(d)!;
                return (
                  <tr key={d} className="border-t border-line">
                    <td className="py-1 pr-3">{date(d)}</td>
                    <td className="py-1 pr-3 text-right tabular-nums">{c.ok || <span className="text-muted">0</span>}</td>
                    <td className="py-1 text-right tabular-nums text-muted">{c.all - c.ok}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-semibold">Apps used</h2>
          <table className="w-full text-sm">
            <tbody>
              {[
                ["deskpop", "DeskPop (businesses set up)", (businesses ?? []).length],
                ["checkmybalance", "Check my Balance", apps.get("checkmybalance") ?? 0],
                ["split", "Split", apps.get("split") ?? 0],
              ].map(([k, label, n]) => (
                <tr key={k as string} className="border-t border-line">
                  <td className="py-1 pr-3">{label}</td>
                  <td className="py-1 text-right tabular-nums">{n}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-muted">Check my Balance and Split count accounts that have opened the app since it moved into this project.</p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-semibold">DeskPop plans</h2>
          <table className="w-full text-sm">
            <tbody>
              {[...plans].map(([k, n]) => (
                <tr key={k} className="border-t border-line">
                  <td className="py-1 pr-3">{k}</td>
                  <td className="py-1 text-right tabular-nums">{n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">DeskPop usage</h2>
        <p className="text-sm text-muted">Entries each business has added, most active first.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-muted">
              <tr>
                <th className="py-2 pr-3 font-normal">Business</th>
                <th className="py-2 pr-3 font-normal">Plan</th>
                <th className="py-2 pr-3 font-normal">Joined</th>
                <th className="py-2 pr-3 font-normal">Last sign-in</th>
                {USAGE.map(([t, label]) => (
                  <th key={t} className="py-2 pr-3 text-right font-normal">
                    {label}
                  </th>
                ))}
                <th className="py-2 text-right font-normal">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ b, u, n, total }) => (
                <tr key={b.owner_id} className="border-t border-line">
                  <td className="py-2 pr-3">
                    <span className="block font-medium">{b.name || "Unnamed"}</span>
                    <span className="block text-xs text-muted">{u?.email ?? b.owner_id}</span>
                  </td>
                  <td className="py-2 pr-3 capitalize">{b.plan}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">{date(b.created_at)}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">{u?.last_sign_in_at ? date(u.last_sign_in_at) : <span className="text-muted">Never</span>}</td>
                  {n.map((c, i) => (
                    <td key={USAGE[i][0]} className={`py-2 pr-3 text-right tabular-nums ${c ? "" : "text-muted"}`}>
                      {c}
                    </td>
                  ))}
                  <td className="py-2 text-right font-medium tabular-nums">{total}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-line font-medium">
                <td className="py-2 pr-3" colSpan={4}>
                  All businesses
                </td>
                {totals.map((c, i) => (
                  <td key={USAGE[i][0]} className="py-2 pr-3 text-right tabular-nums">
                    {c}
                  </td>
                ))}
                <td className="py-2 text-right tabular-nums">{totals.reduce((a, c) => a + c, 0)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}

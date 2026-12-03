import { AccountTabs } from "@/components/AccountTabs";
import { CopyButton } from "@/components/ui";
import { inviteCode } from "@/lib/referrals";
import { siteUrl } from "@/lib/site";
import { createAdminClient, requireUser } from "@/lib/supabase/server";

export const metadata = { title: "Invite friends" };

/** Your invite link: a friend's first paid month is free, and you get a free month when they pay. */
export default async function InvitePage() {
  const { supabase, userId } = await requireUser();
  const { data: biz } = await supabase.from("businesses").select("name, your_name").eq("owner_id", userId).maybeSingle();
  const code = await inviteCode(userId, biz?.name || biz?.your_name || "");
  const link = `${await siteUrl()}/?via=${code}`;

  // counts only: who signed up isn't shown
  const db = createAdminClient();
  const [{ count: joined }, { data: rewards }] = await Promise.all([
    db.from("businesses").select("owner_id", { count: "exact", head: true }).eq("referred_by", code),
    supabase.from("referral_earnings").select("status").eq("kind", "free_month"),
  ]);
  const given = rewards?.filter((r) => r.status === "applied").length ?? 0;
  const waiting = rewards?.filter((r) => r.status === "pending").length ?? 0;
  const text = `I use DeskPop for clients, invoices and tax. Sign up with my link and your first paid month is free: ${link}`;

  return (
    <div className="max-w-2xl space-y-5">
      <AccountTabs current="invite" />
      <div>
        <h2 className="text-base font-semibold">Invite friends, both get a free month</h2>
        <p className="text-sm text-muted">Share your link with another sole trader. When they sign up with it, their first paid month is free, and once they pay for a month you get a month free too.</p>
      </div>
      <div className="card space-y-3 p-4">
        <label className="label" htmlFor="invite-link">
          Your invite link
        </label>
        <div className="flex flex-wrap gap-2">
          <input id="invite-link" className="input min-w-0 flex-1 font-mono text-sm" readOnly value={link} />
          <CopyButton text={link}>Copy link</CopyButton>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <CopyButton text={text}>Copy a message</CopyButton>
          <a className="btn-quiet" href={`mailto:?subject=${encodeURIComponent("A free month of DeskPop")}&body=${encodeURIComponent(text)}`}>
            Email it
          </a>
          <a className="btn-quiet" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
        </div>
      </div>
      <dl className="grid grid-cols-3 gap-3 text-center">
        {[
          ["Signed up", joined ?? 0],
          ["Free months given", given],
          ["Waiting", waiting],
        ].map(([label, n]) => (
          <div key={label} className="card p-3">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="text-2xl font-semibold">{n}</dd>
          </div>
        ))}
      </dl>
      {waiting > 0 && <p className="text-sm text-muted">Free months waiting are added as credit on your plan when you next subscribe.</p>}
      <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
        <li>Your free month is credit worth a month of your plan, used on your next bills. One per friend, the first time they pay.</li>
        <li>It counts for new accounts that sign up from your link. It can&apos;t be used on your own accounts.</li>
        <li>
          Run a blog, newsletter or community for sole traders? Our{" "}
          <a href="/affiliates" className="link">
            affiliate programme
          </a>{" "}
          pays 30% of each payment for a year.
        </li>
      </ul>
    </div>
  );
}

import { LegalPage, OPERATOR } from "@/components/Legal";

export const metadata = {
  title: "Affiliate programme",
  description: "Earn 30% of every payment for 12 months when sole traders sign up to DeskPop from your link. For bloggers, newsletters, accountants and communities.",
  alternates: { canonical: "/affiliates" },
};

export default function AffiliatesPage() {
  const mail = `mailto:${OPERATOR.email}?subject=${encodeURIComponent("DeskPop affiliate programme")}`;
  return (
    <LegalPage title="Affiliate programme">
      <p>
        Write for sole traders, freelancers or small businesses in the UK? Recommend DeskPop and earn <strong>30% of every payment</strong> each account you
        refer makes, for their first <strong>12 months</strong>.
      </p>
      <p>
        <a href={mail}>Apply by email</a>: tell us your name, where you&apos;ll talk about DeskPop (a link to your site, newsletter or channel) and the code
        you&apos;d like in your link. We reply within a few working days.
      </p>

      <h2>How it works</h2>
      <ul>
        <li>You get a link like deskpop.co.uk/?via=yourname. Anyone who signs up for a new DeskPop account from it is yours.</li>
        <li>We don&apos;t use cookies for this: the code travels in the link to the sign-up form. Someone who leaves and comes back later without your link isn&apos;t counted.</li>
        <li>You earn 30% of each payment for a Solo or Pro plan, monthly or yearly, for 12 months from their first payment. Free accounts earn nothing until they upgrade.</li>
        <li>Commission is worked out on what the customer actually paid, after discounts and before VAT if we charge it.</li>
      </ul>

      <h2>Payouts</h2>
      <ul>
        <li>We pay by bank transfer each month once you&apos;re owed £25 or more, for payments made at least 30 days earlier.</li>
        <li>If a payment is refunded or charged back, its commission is cancelled, or taken off your next payout if it was already paid.</li>
        <li>You&apos;re responsible for any tax on what you earn.</li>
      </ul>

      <h2>The rules</h2>
      <ul>
        <li>Say you earn from the link (for example &quot;affiliate link&quot; or &quot;#ad&quot;), as the ASA and CAP Code require.</li>
        <li>Don&apos;t bid on &quot;DeskPop&quot; or misspellings of it in search ads, or use our name in a domain, ad account or social handle.</li>
        <li>Don&apos;t refer yourself, your own businesses or accounts you control, and don&apos;t offer cashback or pay people to sign up.</li>
        <li>No spam, misleading claims (including about tax) or coupon sites, unless we&apos;ve agreed it in writing.</li>
        <li>Describe DeskPop accurately. Tax figures in DeskPop are estimates to help people plan, not tax advice.</li>
      </ul>
      <p>
        We can pause a link or end the programme at any time, and won&apos;t pay commission earned by breaking these rules. Commission already earned fairly is
        still paid. We may change these terms; we&apos;ll email you first.
      </p>

      <h2>Already a DeskPop customer?</h2>
      <p>
        Use your invite link in the app (Account → Invite friends): a friend&apos;s first paid month is free, and you get a free month once they pay.
      </p>
    </LegalPage>
  );
}

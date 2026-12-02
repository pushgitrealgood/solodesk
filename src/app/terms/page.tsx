import type { Metadata } from "next";
import { LegalPage, OPERATOR } from "@/components/Legal";

export const metadata: Metadata = { title: "Terms of service", description: "The terms for using DeskPop.", alternates: { canonical: "/terms" } };

export default function Terms() {
  return (
    <LegalPage title="Terms of service">
      <p>
        These terms are between you and {OPERATOR.name || "DeskPop"}
        {OPERATOR.address && ` (${OPERATOR.address})`}
        {OPERATOR.name && ", who runs DeskPop"}. By creating an account you agree to them. DeskPop is for
        businesses, including sole traders, not for personal or household use.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>Keep access to your email account secure: it&apos;s how you sign in.</li>
        <li>You&apos;re responsible for what happens in your account and for the information you add, including your clients&apos; details.</li>
        <li>You must have the right to put your clients&apos; data into DeskPop and to contact them through it.</li>
      </ul>

      <h2>Plans, trials and payment</h2>
      <ul>
        <li>The Free plan is free. Paid plans (Solo and Pro) are billed monthly or yearly in advance through Stripe, at the prices shown on the website.</li>
        <li>New paid plans start with a free trial. If you don&apos;t cancel before it ends, your plan starts and you&apos;re charged.</li>
        <li>You can change or cancel your plan any time in Account → Plan &amp; billing. Cancelling stops the next charge; you keep your plan until the end of the period you&apos;ve paid for, then move to Free. We don&apos;t refund part-periods unless the law requires it.</li>
        <li>We may change prices with at least 30 days&apos; notice by email. The new price applies from your next billing period.</li>
        <li>If a payment fails, we&apos;ll let you know; if it isn&apos;t sorted, your account moves to Free (you keep your data).</li>
      </ul>

      <h2>Card payments from your clients</h2>
      <p>
        If you connect Stripe, payments from your clients go straight to your own Stripe account, under Stripe&apos;s terms. We aren&apos;t a party to those
        payments and don&apos;t hold your money.
      </p>

      <h2>Acceptable use</h2>
      <p>Don&apos;t use DeskPop to break the law, send spam, store illegal content, harass anyone, or try to access other people&apos;s data or disrupt the service.</p>

      <h2>Tax and financial figures</h2>
      <p>
        Tax estimates, Self Assessment figures, Corporation Tax estimates, late-payment interest and similar figures are guides to help you plan, based on the
        information you enter and rates we update from time to time. They are not tax, legal or financial advice. Check important figures with an accountant.
      </p>

      <h2>Your data</h2>
      <p>
        Your data is yours. We handle it as described in our <a href="/privacy">privacy policy</a>, which includes our data processing terms. You can export it any time
        and delete your account by emailing us.
      </p>

      <h2>Availability and changes</h2>
      <p>
        We aim to keep DeskPop running smoothly but can&apos;t promise it will always be available or error-free. We may improve or change features; if we remove
        something significant from a paid plan, we&apos;ll tell you in advance.
      </p>

      <h2>Liability</h2>
      <p>
        Nothing in these terms limits liability that can&apos;t be limited by law (such as for fraud, or death or personal injury caused by negligence). Otherwise,
        we&apos;re not liable for indirect or consequential losses, or for lost profits, revenue or data, and our total liability in any 12 months is limited to
        what you paid us in that time (or £100 if more).
      </p>

      <h2>Ending your account</h2>
      <p>
        You can stop using DeskPop any time. We may suspend or close accounts that break these terms, normally after warning you. When an account closes we delete its
        data as set out in the privacy policy.
      </p>

      <h2>General</h2>
      <p>
        We may update these terms; we&apos;ll give you notice of significant changes. These terms are governed by the law of England and Wales, and the courts of
        England and Wales have jurisdiction. Contact: <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>.
      </p>
    </LegalPage>
  );
}

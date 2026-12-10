import type { Metadata } from "next";
import { LegalPage, OPERATOR } from "@/components/Legal";
import { GA, ADS, CONSENT_NAMES, CONSENT_ON, PLAUSIBLE, UET } from "@/lib/analytics";

export const metadata: Metadata = { title: "Privacy policy", description: "How DeskPop collects, uses and protects personal data.", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  return (
    <LegalPage title="Privacy policy">
      <p>
        This policy explains how DeskPop (&ldquo;we&rdquo;, &ldquo;us&rdquo;) handles personal data. {OPERATOR.name && (
          <>
            DeskPop is run by {OPERATOR.name}
            {OPERATOR.address && `, ${OPERATOR.address}`}.{" "}
          </>
        )}
        {OPERATOR.ico && <>We are registered with the Information Commissioner&apos;s Office (registration number {OPERATOR.ico}). </>}Questions: <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>.
      </p>

      <h2>Two kinds of data</h2>
      <ul>
        <li>
          <strong>Your account data</strong> (your name, email, business details, billing). For this, we are the <em>controller</em>.
        </li>
        <li>
          <strong>Data you put in about your clients</strong> (their names, contact details, projects, messages, invoices). For this, you are the controller and we
          are your <em>processor</em>: we only use it to run DeskPop for you, under these terms and our data processing terms below.
        </li>
      </ul>

      <h2>What we collect</h2>
      <ul>
        <li>Account details: email address, and anything you add in Account (business name, your name, address, logo, payment details for your invoices).</li>
        <li>What you create in DeskPop: clients, projects, to-dos, approvals and files, invoices, quotes, time, money in and out, receipts.</li>
        <li>Billing: your plan and subscription status. Card details are handled by Stripe; we never see or store your card number.</li>
        <li>If you signed up from an invite or partner link: the code in that link, so we can give the reward. The person or partner who invited you sees only how many sign-ups and payments their link brought, never your details.</li>
        <li>Technical data: sign-in sessions, and basic logs our hosting providers keep for security and reliability.</li>
        <li>When your clients use their client page or a private link: their name if they type it, their approvals, comments and quote responses, and when they open an invoice or quote.</li>
        {(PLAUSIBLE || CONSENT_ON) && (
          <li>
            Visits to our public website (the home page, free tools and legal pages): which pages are visited, where visitors came from, and whether they sign up or
            upgrade.{PLAUSIBLE && " Plausible counts these without cookies or personal data."}
            {CONSENT_ON && ` ${CONSENT_NAMES} only do so if you accept cookies.`} Nothing from inside your account, your client pages or private links
            is included.
          </li>
        )}
      </ul>

      <h2>Why we use it, and our lawful basis</h2>
      <ul>
        <li>To provide DeskPop to you (contract).</li>
        <li>To take payment for paid plans and keep records (contract, legal obligation).</li>
        <li>To keep DeskPop secure, prevent abuse and fix problems (legitimate interests).</li>
        <li>To send you service emails, such as sign-in links and billing notices (contract). We don&apos;t send marketing without your consent.</li>
        {PLAUSIBLE && <li>To count website visits and see which pages help people, with Plausible (legitimate interests; no cookies, no personal data).</li>}
        {CONSENT_ON && <li>To measure which pages and ads bring visitors and sign-ups, with {CONSENT_NAMES} (your consent, which you can withdraw).</li>}
      </ul>

      <h2>Who we share it with</h2>
      <p>Only the providers that run DeskPop, each under a data processing agreement:</p>
      <ul>
        <li>Supabase: database, file storage and sign-in (data stored in London, UK).</li>
        <li>Netlify: website hosting (may process requests in the USA, under the UK International Data Transfer Addendum / standard contractual clauses).</li>
        <li>Resend: sending emails (EU, Ireland).</li>
        <li>Stripe: subscription billing and, if you connect it, your clients&apos; card payments.</li>
        {PLAUSIBLE && <li>Plausible Analytics: cookieless website statistics (EU, Germany).</li>}
        {GA && <li>Google Analytics: website statistics, only with your consent (may process data in the USA, under the UK Extension to the EU–US Data Privacy Framework).</li>}
        {ADS && <li>Google Ads: measuring which ads lead to sign-ups, only with your consent (as above).</li>}
        {UET && <li>Microsoft Advertising: measuring which ads lead to sign-ups, only with your consent (may process data in the USA, under the UK Extension to the EU–US Data Privacy Framework).</li>}
      </ul>
      <p>
        We don&apos;t sell personal data
        {ADS ? ", and nothing from inside your account or your clients' pages is used for advertising." : ", and we don't use it for advertising."}
      </p>

      <h2>How long we keep it</h2>
      <p>
        While your account is open. If you close it, we delete your data within 30 days, except billing records we must keep for up to 6 years for tax. You can
        export your data at any time (Account → Export).
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask to see, correct, delete or move your personal data, or object to how we use it. Email <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>. If
        you&apos;re unhappy with our answer you can complain to the ICO at <a href="https://ico.org.uk">ico.org.uk</a>.
      </p>
      <p>If you&apos;re one of our customers&apos; clients, please contact the business that invited you first, as they control your data.</p>

      <h2>Security</h2>
      <p>
        Data is encrypted in transit and at rest. Each account can only ever see its own records. Client pages are protected by a PIN, with lockouts after wrong
        attempts, and private links use long random addresses.
      </p>

      <h2>Data processing terms (for our customers)</h2>
      <p>
        When we process your clients&apos; data for you, we: act only on your instructions (using DeskPop); keep it confidential; keep it secure; use only the
        providers listed above (and tell you before adding new ones); help you respond to your clients&apos; requests; tell you without undue delay about any
        breach; delete or return it when you close your account; and give you the information you need to show compliance.
      </p>

      <h2>Changes</h2>
      <p>If we change this policy in a significant way, we&apos;ll tell you by email or in the app first.</p>
    </LegalPage>
  );
}

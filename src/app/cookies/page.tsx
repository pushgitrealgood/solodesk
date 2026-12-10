import type { Metadata } from "next";
import { CONSENT_NAMES, CONSENT_ON, GOOGLE_ON, UET } from "@/lib/analytics";
import { LegalPage, OPERATOR } from "@/components/Legal";

export const metadata: Metadata = { title: "Cookies", description: "The cookies DeskPop uses.", alternates: { canonical: "/cookies" } };

export default function Cookies() {
  return (
    <LegalPage title="Cookies">
      {CONSENT_ON ? (
        <p>
          DeskPop uses cookies that are needed for it to work, and, only if you accept them in the banner, {CONSENT_NAMES} cookies to see how people find the
          website. Nothing from inside your account or your clients&apos; pages is sent to them.
        </p>
      ) : (
        <p>DeskPop only uses cookies that are strictly necessary for it to work, so we don&apos;t ask for consent and there are no tracking or advertising cookies.</p>
      )}
      <div className="overflow-x-auto">
        <table className="tbl">
          <thead>
            <tr>
              <th>Cookie</th>
              <th>What it&apos;s for</th>
              <th>How long</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="font-mono text-xs">sb-…-auth-token</td>
              <td>Keeps you signed in to DeskPop</td>
              <td>Until you sign out (refreshed while you use it)</td>
            </tr>
            <tr>
              <td className="font-mono text-xs">portal_…</td>
              <td>Remembers that a client entered the right PIN for their client page</td>
              <td>30 days, or until they lock the page</td>
            </tr>
            {GOOGLE_ON && (
              <tr>
                <td className="font-mono text-xs">_ga, _ga_…, _gcl_au</td>
                <td>Google Analytics and Google Ads: which pages and ads bring visitors, and whether they sign up. Only after you accept.</td>
                <td>Up to 2 years</td>
              </tr>
            )}
            {UET && (
              <tr>
                <td className="font-mono text-xs">_uetsid, _uetvid, MUID</td>
                <td>Microsoft Advertising: which ads bring visitors, and whether they sign up. Only after you accept.</td>
                <td>Up to 13 months</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {CONSENT_ON && (
        <p>
          To change your choice, clear this site&apos;s data in your browser and the banner will ask again.
        </p>
      )}
      <p>
        Your browser may also store small preferences on your device (such as which sections you&apos;ve collapsed, and your cookie choice). These never leave
        your device. Visitor numbers on the public website may be counted with Plausible, which uses no cookies and stores nothing about you. Card payments
        happen on Stripe&apos;s own pages, which have their own cookies policy.
      </p>
      <p>
        Questions: <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>.
      </p>
    </LegalPage>
  );
}

import type { Metadata } from "next";
import { LegalPage, OPERATOR } from "@/components/Legal";

export const metadata: Metadata = { title: "Cookies", description: "The cookies DeskPop uses.", alternates: { canonical: "/cookies" } };

export default function Cookies() {
  return (
    <LegalPage title="Cookies">
      <p>DeskPop only uses cookies that are strictly necessary for it to work, so we don&apos;t ask for consent and there are no tracking or advertising cookies.</p>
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
          </tbody>
        </table>
      </div>
      <p>
        Your browser may also store small preferences on your device (such as which sections you&apos;ve collapsed). These never leave your device. Card payments
        happen on Stripe&apos;s own pages, which have their own cookies policy.
      </p>
      <p>
        Questions: <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>.
      </p>
    </LegalPage>
  );
}

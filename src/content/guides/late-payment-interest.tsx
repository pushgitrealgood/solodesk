import Link from "next/link";
import type { Guide } from "./types";

export const latePaymentInterest: Guide = {
  slug: "charge-interest-on-late-invoices",
  title: "How to charge interest on a late invoice (UK)",
  description:
    "Your rights under the Late Payment of Commercial Debts Act: the statutory interest rate, the £40, £70 or £100 compensation, how to work it out and how to ask for it without falling out with a client.",
  metaDescription:
    "Claim statutory interest (8% plus the reference rate) and £40 to £100 compensation on a late UK invoice: how to work it out and ask without falling out.",
  published: "2026-12-03",
  updated: "2026-12-03",
  readMins: 5,
  tool: { href: "/tools/late-payment-interest-calculator", label: "Work it out with the late payment interest calculator" },
  cta: { heading: "Let the reminders go out for you", text: "DeskPop emails polite reminders when an invoice goes overdue and adds statutory interest and compensation in one click." },
  body: () => (
    <>
      <p>
        If another business pays you late, the law is on your side. The Late Payment of Commercial Debts (Interest) Act 1998 lets you add interest and a fixed
        sum of compensation to any overdue invoice between businesses, even if your terms never mentioned it.
      </p>

      <h2>Who it applies to</h2>
      <ul>
        <li>Business-to-business invoices: your client is a company, partnership, sole trader or public body.</li>
        <li>Not consumers. For private individuals you can only charge interest if your contract with them says so.</li>
        <li>If your contract sets its own &ldquo;substantial&rdquo; remedy for late payment, that applies instead.</li>
      </ul>

      <h2>When an invoice counts as late</h2>
      <p>
        From the day after the due date you agreed. If you didn&apos;t agree one, payment is due 30 days after the client received the invoice or the work,
        whichever is later. Between businesses, agreed terms over 60 days have to be fair to both sides.
      </p>

      <h2>The interest rate</h2>
      <p>
        <strong>8% a year above the Bank of England &ldquo;reference rate&rdquo;.</strong> The reference rate is the base rate on 31 December (for debts due
        January to June) or 30 June (for debts due July to December), and it stays fixed for those six months. It&apos;s simple interest, not compound:
      </p>
      <p>
        <strong>Interest = invoice total × (reference rate + 8%) × days late ÷ 365</strong>
      </p>
      <p>
        For example, a £1,200 invoice due on 19 October 2026 and paid 45 days late: 3.75% + 8% = 11.75% a year, so £1,200 × 11.75% × 45 ÷ 365 = £17.38.
      </p>

      <h2>The fixed compensation</h2>
      <p>On top of the interest you can claim a fixed sum for each late invoice:</p>
      <ul>
        <li>£40 for invoices under £1,000</li>
        <li>£70 for £1,000 to £9,999.99</li>
        <li>£100 for £10,000 or more</li>
      </ul>
      <p>
        So the £1,200 example comes to £17.38 + £70 = <strong>£87.38</strong>. You can also claim reasonable costs of recovering the debt beyond that, such as a
        collection agency&apos;s fees.
      </p>

      <h2>How to ask for it</h2>
      <ol className="space-y-1">
        <li>Send a friendly reminder first. Most late payments are forgotten invoices, not refusals.</li>
        <li>If it&apos;s still unpaid, send the invoice again with the interest and compensation added as separate lines, naming the Act.</li>
        <li>Keep it factual: the original due date, the days overdue, the rate and the amounts.</li>
        <li>
          If they still don&apos;t pay, you can use the{" "}
          <a href="https://www.gov.uk/make-court-claim-for-money" rel="noopener">
            Money Claim Online service
          </a>
          .
        </li>
      </ol>
      <p>
        You don&apos;t have to claim it. Plenty of people use it as leverage (&ldquo;we&apos;re entitled to add £87.38, but we&apos;d rather just be paid by
        Friday&rdquo;) and waive it for good clients.
      </p>

      <h2>Make it less likely to happen</h2>
      <ul>
        <li>Put your payment terms and a due date on every invoice, and a line saying you charge statutory interest on late payments.</li>
        <li>Invoice as soon as the work is done, and take a deposit on bigger jobs.</li>
        <li>Make paying easy: bank details on the invoice, or a card payment link.</li>
      </ul>

      <p className="text-sm text-muted">
        Source:{" "}
        <a href="https://www.gov.uk/late-commercial-payments-interest-debt-recovery" rel="noopener">
          GOV.UK: late commercial payments
        </a>
        . This guide is general information, not legal advice. Try the <Link href="/tools/late-payment-interest-calculator">calculator</Link> for your own
        invoice.
      </p>
    </>
  ),
};

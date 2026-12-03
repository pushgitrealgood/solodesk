import type { Metadata } from "next";
import { faqJsonLd, ToolArticle, ToolPage } from "@/components/ToolPage";
import { REFERENCE_RATES, serverFallbackRate } from "@/lib/latefee";
import { LateFeeCalculator } from "./LateFeeCalculator";

export const metadata: Metadata = {
  title: "Late payment interest calculator (UK)",
  description:
    "Work out the statutory interest and compensation you can add to a late invoice under the Late Payment of Commercial Debts Act: 8% plus the Bank of England reference rate, and £40, £70 or £100 per invoice.",
  alternates: { canonical: "/tools/late-payment-interest-calculator" },
};

const FAQS = [
  {
    q: "How much interest can I charge on a late invoice in the UK?",
    a: "For business-to-business invoices, the Late Payment of Commercial Debts (Interest) Act 1998 lets you charge 8% a year above the Bank of England reference rate, from the day after payment was due until it's paid, unless your contract sets a different substantial remedy.",
  },
  {
    q: "What is the reference rate?",
    a: "The Bank of England base rate on 31 December (for debts due from January to June) or 30 June (for debts due from July to December). It stays fixed for those six months, even if the base rate changes.",
  },
  {
    q: "What fixed compensation can I add?",
    a: "£40 for invoices under £1,000, £70 for £1,000 to £9,999.99, and £100 for £10,000 or more, per invoice. You can also claim reasonable recovery costs above that.",
  },
  {
    q: "Can I charge late payment interest to consumers?",
    a: "No. The Act only covers business-to-business debts. For consumers you can only charge interest if your contract with them says so.",
  },
];

export default function Page() {
  const today = new Date().toISOString().slice(0, 10);
  const recent = [...REFERENCE_RATES].reverse().slice(0, 4);
  return (
    <ToolPage
      title="Late payment interest calculator"
      intro={<p>How much statutory interest and compensation you can add to an overdue business invoice in the UK. Free, nothing to sign up for.</p>}
      cta={{
        heading: "Stop chasing invoices by hand",
        text: "DeskPop emails polite reminders when an invoice goes overdue, and adds the statutory interest and compensation in one click when you need to.",
      }}
      jsonLd={faqJsonLd(FAQS)}
    >
      <LateFeeCalculator fallbackRate={serverFallbackRate()} today={today} />
      <ToolArticle>
        <h2>How it&apos;s worked out</h2>
        <p>
          Under the Late Payment of Commercial Debts (Interest) Act 1998, a business that pays another business late owes simple interest at{" "}
          <strong>8% a year above the reference rate</strong>, from the day after the payment was due. On top of that you can claim a{" "}
          <strong>fixed sum</strong> for each invoice: £40 under £1,000, £70 up to £9,999.99, and £100 from £10,000.
        </p>
        <p>Interest = invoice total × (reference rate + 8%) × days late ÷ 365.</p>
        <h2>Reference rates</h2>
        <ul>
          {recent.map((r) => (
            <li key={r.from}>
              Debts due {r.from.endsWith("01-01") ? "1 January – 30 June" : "1 July – 31 December"} {r.from.slice(0, 4)}: {r.rate}% (so {r.rate + 8}% a year)
            </li>
          ))}
        </ul>
        <h2>Questions</h2>
        {FAQS.map((f) => (
          <div key={f.q}>
            <p className="font-semibold">{f.q}</p>
            <p>{f.a}</p>
          </div>
        ))}
        <p className="text-sm text-muted">
          Source:{" "}
          <a href="https://www.gov.uk/late-commercial-payments-interest-debt-recovery" rel="noopener">
            GOV.UK: late commercial payments
          </a>
          . This is an estimate to help you, not legal advice.
        </p>
      </ToolArticle>
    </ToolPage>
  );
}

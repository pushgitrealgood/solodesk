import type { Metadata } from "next";
import Link from "next/link";
import { faqJsonLd, ToolArticle, ToolPage } from "@/components/ToolPage";
import { RATES } from "@/lib/tax";
import { DayRateCalculator } from "./DayRateCalculator";

export const metadata: Metadata = {
  title: "Freelance day rate calculator (UK)",
  description: `Work out the day rate you need as a UK freelancer or sole trader: from the take-home pay you want, after ${RATES.label} tax, costs and time off.`,
  alternates: { canonical: "/tools/day-rate-calculator" },
};

const FAQS = [
  {
    q: "How do I work out my freelance day rate?",
    a: "Start from what you want to take home a year. Add the income tax and National Insurance on that, and your business costs, to get the income you need. Then divide it by the days you can actually bill: working days, minus holidays and sick days, times the share of your time that's billable.",
  },
  {
    q: "How many days a year can a freelancer bill?",
    a: "Fewer than you think. With 7 weeks off (holidays, bank holidays and some sick days) and 5-day weeks, you have about 225 working days. If 70% of that is billable, it's around 158 days. The rest goes on admin, finding work and gaps between projects.",
  },
  {
    q: "Should I add VAT to my day rate?",
    a: "Only if you're VAT registered. You have to register once your turnover goes over £90,000 in 12 months. If you are, add 20% VAT on top of the rate this calculator gives you.",
  },
  {
    q: "Day rate or hourly rate?",
    a: "Many freelancers quote a day rate, or a fixed price per project worked out from it, because it rewards working efficiently. The hourly figure here assumes a 7.5-hour billable day.",
  },
];

export default function Page() {
  return (
    <ToolPage
      title="Freelance day rate calculator"
      intro={
        <p>
          The day rate you need to charge to take home the pay you want, after {RATES.label} income tax and National Insurance, business costs and time off. Free,
          nothing to sign up for.
        </p>
      }
      cta={{
        heading: "Quote it, get it accepted, get paid",
        text: "DeskPop sends quotes your clients accept online, turns them into invoices, and keeps your tax figures up to date as the money comes in.",
      }}
      jsonLd={faqJsonLd(FAQS)}
    >
      <DayRateCalculator />
      <ToolArticle>
        <h2>How it&apos;s worked out</h2>
        <ul>
          <li>It finds the profit that leaves your take-home pay after income tax, Class 4 National Insurance and any student loan, at {RATES.label} rates.</li>
          <li>It adds your business costs to get the income you need.</li>
          <li>It divides that by your billable days: weeks worked × days a week × the share of time you can bill.</li>
        </ul>
        <p>
          It assumes self-employment is your only income and uses rates for England, Wales and Northern Ireland. For the tax on a profit you already know, use
          the <Link href="/tools/self-employed-tax-calculator">self-employed tax calculator</Link>.
        </p>
        <h2>Questions</h2>
        {FAQS.map((f) => (
          <div key={f.q}>
            <h3>{f.q}</h3>
            <p>{f.a}</p>
          </div>
        ))}
      </ToolArticle>
    </ToolPage>
  );
}

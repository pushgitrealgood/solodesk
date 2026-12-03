import type { Metadata } from "next";
import { faqJsonLd, ToolArticle, ToolPage } from "@/components/ToolPage";
import { RATES } from "@/lib/tax";
import { TaxCalculator } from "./TaxCalculator";

export const metadata: Metadata = {
  title: `Self-employed tax calculator ${RATES.label}: how much to put aside`,
  description: `Work out the income tax, Class 4 National Insurance and student loan on your sole trader profit for ${RATES.label}, how much to put aside each month, and your payments on account.`,
  alternates: { canonical: "/tools/self-employed-tax-calculator" },
};

const FAQS = [
  {
    q: "How much tax should I put aside as a sole trader?",
    a: "It depends on your profit. Many sole traders earning £30,000 to £50,000 profit need to put aside around 20% to 25% of their income for income tax and Class 4 National Insurance. Enter your figures above for your own percentage.",
  },
  {
    q: "What National Insurance do self-employed people pay?",
    a: `Class 4 National Insurance: ${Math.round(RATES.class4Main * 100)}% on profits between £${RATES.class4Lower.toLocaleString("en-GB")} and £${RATES.class4Upper.toLocaleString("en-GB")}, and ${Math.round(RATES.class4Additional * 100)}% above that. Class 2 is no longer compulsory.`,
  },
  {
    q: "What is the trading allowance?",
    a: "If your business expenses are under £1,000 you can deduct a flat £1,000 instead. The calculator picks whichever is better.",
  },
  {
    q: "What are payments on account?",
    a: "If your tax bill is £1,000 or more, HMRC usually asks for advance payments towards next year: half on 31 January and half on 31 July, on top of the balance for the year just gone.",
  },
];

export default function Page() {
  return (
    <ToolPage
      title="Self-employed tax calculator"
      intro={
        <p>
          How much income tax and National Insurance you&apos;ll owe on your sole trader profit for {RATES.label}, and how much to put aside each month. Free, nothing to
          sign up for.
        </p>
      }
      cta={{
        heading: "Know what to put aside, all year",
        text: "DeskPop adds up your income and expenses as you invoice and spend, lays them out box by box for your Self Assessment, and shows the tax to put aside as you go.",
      }}
      jsonLd={faqJsonLd(FAQS)}
    >
      <TaxCalculator />
      <ToolArticle>
        <h2>How it&apos;s worked out</h2>
        <ul>
          <li>
            Profit is your income minus your business expenses (or the £1,000 trading allowance, if that&apos;s more).
          </li>
          <li>
            The first £{RATES.personalAllowance.toLocaleString("en-GB")} is tax-free (the personal allowance), shrinking by £1 for every £2 of income over £
            {RATES.allowanceTaperFrom.toLocaleString("en-GB")}.
          </li>
          <li>
            Income tax is {RATES.basicRate * 100}% on the next £{RATES.basicBand.toLocaleString("en-GB")}, {RATES.higherRate * 100}% up to £
            {RATES.additionalFrom.toLocaleString("en-GB")}, then {RATES.additionalRate * 100}%.
          </li>
          <li>
            Class 4 National Insurance is {Math.round(RATES.class4Main * 100)}% on profits between £{RATES.class4Lower.toLocaleString("en-GB")} and £
            {RATES.class4Upper.toLocaleString("en-GB")}, and {Math.round(RATES.class4Additional * 100)}% above.
          </li>
        </ul>
        <h2>Questions</h2>
        {FAQS.map((f) => (
          <div key={f.q}>
            <p className="font-semibold">{f.q}</p>
            <p>{f.a}</p>
          </div>
        ))}
        <p className="text-sm text-muted">
          Sources:{" "}
          <a href="https://www.gov.uk/income-tax-rates" rel="noopener">
            GOV.UK income tax rates
          </a>
          ,{" "}
          <a href="https://www.gov.uk/self-employed-national-insurance-rates" rel="noopener">
            self-employed National Insurance
          </a>
          . An estimate to help you plan, not tax advice.
        </p>
      </ToolArticle>
    </ToolPage>
  );
}

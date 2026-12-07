import Link from "next/link";
import { RATES } from "@/lib/tax";
import type { Guide } from "./types";

const gbp = (n: number) => `£${n.toLocaleString("en-GB")}`;

export const taxToPutAside: Guide = {
  slug: "how-much-tax-to-put-aside-sole-trader",
  title: "How much tax should a sole trader put aside?",
  description: `A simple way to work out how much of every payment to save for income tax and National Insurance as a sole trader in ${RATES.label}, with examples, payment dates and payments on account.`,
  metaDescription: `How much of each payment a UK sole trader should save for income tax and National Insurance in ${RATES.label}, with examples and payment dates.`,
  published: "2026-12-03",
  updated: "2026-12-03",
  readMins: 5,
  tool: { href: "/tools/self-employed-tax-calculator", label: "Get your own figure with the self-employed tax calculator" },
  cta: { heading: "See your tax figure as you go", text: "DeskPop adds up what you invoice and spend and shows the tax to put aside all year, box by box for your Self Assessment." },
  body: () => (
    <>
      <p>
        Nobody takes tax off what your clients pay you, so it&apos;s on you to keep some back. The easy way is to move a fixed percentage of every payment into a
        separate savings account the day it arrives. Here&apos;s how to pick the percentage.
      </p>

      <h2>What you pay tax on</h2>
      <p>
        Your <strong>profit</strong>: what you earned minus allowable business expenses. If your expenses are under {gbp(RATES.tradingAllowance)}, you can deduct a
        flat {gbp(RATES.tradingAllowance)} trading allowance instead.
      </p>

      <h2>What you pay ({RATES.label}, England, Wales and Northern Ireland)</h2>
      <ul>
        <li>
          <strong>Income tax:</strong> nothing on the first {gbp(RATES.personalAllowance)}, {RATES.basicRate * 100}% on the next {gbp(RATES.basicBand)},{" "}
          {RATES.higherRate * 100}% up to {gbp(RATES.additionalFrom)}, then {RATES.additionalRate * 100}%. The tax-free allowance shrinks above{" "}
          {gbp(RATES.allowanceTaperFrom)}.
        </li>
        <li>
          <strong>Class 4 National Insurance:</strong> {Math.round(RATES.class4Main * 100)}% on profit between {gbp(RATES.class4Lower)} and {gbp(RATES.class4Upper)},
          then {Math.round(RATES.class4Additional * 100)}%.
        </li>
        <li>
          <strong>Student loan</strong>, if you have one: usually 9% of income over your plan&apos;s threshold.
        </li>
      </ul>
      <p>Scotland has different income tax bands, so the figures there are a little different.</p>

      <h2>Rough percentages to save</h2>
      <p>Of your income (before expenses), assuming 10% goes on expenses and no other income:</p>
      <ul>
        <li>Earning £20,000: about 7%</li>
        <li>Earning £30,000: about 12.5%</li>
        <li>Earning £40,000: about 15%</li>
        <li>Earning £60,000: about 19%</li>
      </ul>
      <p>
        If you also have a job or other income, more of your profit falls in higher bands, so save more. Many people round up to 20% or 25% and treat anything
        left over as a bonus.
      </p>

      <h2>When you pay</h2>
      <ul>
        <li>
          <strong>31 January:</strong> the balance for the tax year that ended the previous April, plus your first payment on account for the current year.
        </li>
        <li>
          <strong>31 July:</strong> your second payment on account.
        </li>
      </ul>
      <p>
        <strong>Payments on account</strong> catch out a lot of people in their second year. If your bill is {gbp(RATES.paymentOnAccountMin)} or more, HMRC asks
        for half of it again in advance towards the next year, on 31 January and 31 July. So the first January can mean paying roughly 1.5 times your
        year&apos;s bill at once. Save for it from the start.
      </p>

      <h2>Make it automatic</h2>
      <ul>
        <li>Open a separate savings account just for tax.</li>
        <li>Move your percentage across every time a client pays.</li>
        <li>Check the figure each quarter as your income changes, and keep receipts for every business expense.</li>
      </ul>

      <p className="text-sm text-muted">
        Sources:{" "}
        <a href="https://www.gov.uk/income-tax-rates" rel="noopener">
          income tax rates
        </a>
        ,{" "}
        <a href="https://www.gov.uk/self-employed-national-insurance-rates" rel="noopener">
          self-employed National Insurance
        </a>
        ,{" "}
        <a href="https://www.gov.uk/understand-self-assessment-bill/payments-on-account" rel="noopener">
          payments on account
        </a>
        . General information, not tax advice. Work out your own figure with the <Link href="/tools/self-employed-tax-calculator">tax calculator</Link>.
      </p>
    </>
  ),
};

import Link from "next/link";
import type { Guide } from "./types";

export const selfAssessmentDeadline: Guide = {
  slug: "self-assessment-deadline-sole-trader-checklist",
  title: "Self Assessment deadline, 31 January 2027: a sole trader's checklist",
  seoTitle: "Self Assessment deadline 2027: sole trader checklist",
  description:
    "The 2025/26 tax return and tax bill are due on 31 January 2027. What to gather, how to fill in the self-employment pages, payments on account, penalties, and what to do if you can't pay.",
  metaDescription: "Your 2025/26 tax return and bill are due 31 January 2027. What to gather, payments on account, penalties, and what to do if you can't pay in full.",
  published: "2026-12-07",
  updated: "2026-12-07",
  readMins: 6,
  tool: { href: "/tools/self-employed-tax-calculator", label: "Check what to put aside next year with the self-employed tax calculator" },
  cta: { heading: "Next January, have the figures ready", text: "DeskPop adds up what you invoice and spend as you go, box by box for the self-employment pages, so the return takes minutes." },
  body: () => (
    <>
      <p>
        If you were self-employed at any point between 6 April 2025 and 5 April 2026, your online tax return for 2025/26 is due by{" "}
        <strong>31 January 2027</strong>. Any tax you owe for that year is due the same day. Here&apos;s what to do, in order.
      </p>

      <h2>The dates</h2>
      <ul>
        <li>
          <strong>31 January 2027:</strong> file your 2025/26 return online, and pay the balance for 2025/26 plus your first payment on account for 2026/27
          (if you have to make them).
        </li>
        <li>
          <strong>31 July 2027:</strong> your second payment on account for 2026/27.
        </li>
        <li>
          The paper return deadline (31 October 2026) has passed, so file online.
        </li>
      </ul>

      <h2>1. Make sure you can log in</h2>
      <p>
        You&apos;ll need your <strong>Unique Taxpayer Reference</strong> (UTR) and your HMRC online account. If you&apos;ve never filed before, register now: HMRC
        posts an activation code, which can take up to 10 days to arrive. Leaving this to the last week is the most common way people miss the deadline.
      </p>

      <h2>2. Gather your figures</h2>
      <ul>
        <li>Your total business income for 6 April 2025 to 5 April 2026 (what you invoiced and were paid, depending on how you keep your books).</li>
        <li>Your allowable expenses for the same period, by type: travel, phone and internet, software, equipment, use of home and so on.</li>
        <li>Your P60 or P45 if you were also employed, plus any bank interest, dividends, rental income or pension contributions.</li>
        <li>Your student loan plan, if you have one, and any Gift Aid donations.</li>
      </ul>
      <p>
        If your expenses were under £1,000, you can claim the £1,000 trading allowance instead of listing them. If your turnover was under £90,000, you can
        use the short self-employment pages and give one total for expenses.
      </p>

      <h2>3. Fill in the return</h2>
      <p>
        Go through each section HMRC asks about and answer yes or no. For the self-employment pages, enter your income and expenses. HMRC works out your income
        tax and Class 4 National Insurance as you go, and shows the bill before you submit. You can save and come back.
      </p>

      <h2>4. Check your payments on account</h2>
      <p>
        If your bill is £1,000 or more (and less than 80% of your tax was taken at source), HMRC asks for half of it again in advance towards 2026/27. In your
        first year of self-employment, this can mean paying around one and a half times your bill in January.
      </p>
      <p>
        If you know your income has dropped this year, you can ask HMRC to reduce your payments on account. Only do it if you&apos;re sure: if you reduce them too
        far, you&apos;ll pay interest on the difference.
      </p>

      <h2>5. Pay</h2>
      <p>
        Pay by bank transfer or debit card, or set up a Direct Debit at least 3 working days before the deadline. Use your UTR followed by the letter K as the
        payment reference.
      </p>

      <h2>If you can&apos;t pay it all</h2>
      <p>
        <strong>File on time anyway.</strong> The late filing penalty applies even if you can&apos;t pay. Then, if you owe £30,000 or less, you can usually set up
        a monthly payment plan online (Time to Pay) without calling HMRC. You&apos;ll pay interest, but no late payment penalty while you keep to the plan.
      </p>

      <h2>What happens if you&apos;re late</h2>
      <ul>
        <li>
          <strong>Filing late:</strong> £100 straight away, even if you owe nothing. After 3 months, £10 a day for up to 90 days. After 6 and 12 months, a further
          5% of the tax due or £300, whichever is more.
        </li>
        <li>
          <strong>Paying late:</strong> interest from 1 February at the Bank of England base rate plus 4%, and penalties of 5% of the unpaid tax at 30 days, 6
          months and 12 months.
        </li>
      </ul>

      <h2>Make next year easier</h2>
      <ul>
        <li>Keep your income and expenses up to date every month, not every January.</li>
        <li>
          Save a percentage of every payment in a separate account. Our guide on{" "}
          <Link href="/guides/how-much-tax-to-put-aside-sole-trader">how much tax to put aside</Link> has rough figures.
        </li>
        <li>
          If your income is over £30,000, check whether{" "}
          <Link href="/guides/making-tax-digital-income-tax-sole-traders">Making Tax Digital for Income Tax</Link> applies to you from April 2027.
        </li>
      </ul>
      <p className="text-sm text-muted">
        This is general information, not tax advice. Check GOV.UK for the current rules, or ask an accountant if your situation is complicated.
      </p>
    </>
  ),
};

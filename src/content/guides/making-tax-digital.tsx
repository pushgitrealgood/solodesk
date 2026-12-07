import type { Guide } from "./types";

export const makingTaxDigital: Guide = {
  slug: "making-tax-digital-income-tax-sole-traders",
  title: "Making Tax Digital for Income Tax: what sole traders need to know",
  description:
    "Who has to join Making Tax Digital for Income Tax and when (£50,000 from April 2026, £30,000 from April 2027, £20,000 from April 2028), what quarterly updates are, and how to get ready.",
  seoTitle: "Making Tax Digital for sole traders: a plain guide",
  metaDescription:
    "Who must join Making Tax Digital for Income Tax and when (£50k from April 2026, £30k in 2027, £20k in 2028), what quarterly updates are and how to prepare.",
  published: "2026-12-03",
  updated: "2026-12-03",
  readMins: 6,
  cta: {
    heading: "Get your records in shape now",
    text: "DeskPop keeps your income and expenses in the right Self Assessment categories as you go, with your MTD quarterly deadlines in your diary.",
  },
  body: () => (
    <>
      <p>
        Making Tax Digital (MTD) for Income Tax changes how many sole traders and landlords deal with HMRC. Instead of one Self Assessment return a year, you keep
        digital records and send a short update every quarter, using software that works with HMRC.
      </p>

      <h2>Who has to join, and when</h2>
      <p>
        It depends on your <strong>qualifying income</strong>: your total self-employment and property income <em>before</em> expenses (turnover, not profit),
        from the tax return two years earlier.
      </p>
      <ul>
        <li>
          <strong>From 6 April 2026:</strong> qualifying income over £50,000 (based on your 2024/25 return).
        </li>
        <li>
          <strong>From 6 April 2027:</strong> over £30,000 (based on your 2025/26 return).
        </li>
        <li>
          <strong>From 6 April 2028:</strong> over £20,000.
        </li>
      </ul>
      <p>
        Income from a job (PAYE), pensions or savings doesn&apos;t count towards the threshold. Some people are exempt or can apply to be, for example if
        it isn&apos;t practical for them to use digital tools.
      </p>

      <h2>What changes</h2>
      <ul>
        <li>
          <strong>Digital records:</strong> you record each business income and expense in MTD-compatible software (or a spreadsheet connected to bridging software).
        </li>
        <li>
          <strong>Quarterly updates:</strong> totals of income and expenses sent to HMRC four times a year. They&apos;re summaries, not tax returns, and you
          don&apos;t pay tax with them.
        </li>
        <li>
          <strong>Final declaration:</strong> by 31 January after the tax year, you confirm your figures and add anything else (other income, allowances). This
          replaces the Self Assessment return for you.
        </li>
        <li>
          <strong>Paying tax</strong> doesn&apos;t change: still 31 January and 31 July, with payments on account.
        </li>
      </ul>

      <h2>Quarterly deadlines</h2>
      <p>For the standard quarters (6 April to 5 July and so on), updates are due by:</p>
      <ul>
        <li>7 August (for April to July)</li>
        <li>7 November (for July to October)</li>
        <li>7 February (for October to January)</li>
        <li>7 May (for January to April)</li>
      </ul>
      <p>You can choose calendar quarters (April to June and so on) instead. Late updates build up penalty points, and enough points lead to a fine.</p>

      <h2>How to get ready</h2>
      <ol className="space-y-1">
        <li>Check your qualifying income on your last return to see which year you join.</li>
        <li>Start keeping every sale and expense digitally now, in categories that match the Self Assessment boxes.</li>
        <li>Keep business money in a separate bank account; it makes the records far easier.</li>
        <li>Pick HMRC-recognised software for sending the updates. HMRC lists them on GOV.UK.</li>
        <li>Sign up through GOV.UK before your first quarter starts. HMRC will usually write to you too.</li>
      </ol>

      <h2>Earning less than £20,000?</h2>
      <p>
        You don&apos;t have to join for now, but good digital records still save you time every January, and you can volunteer to join early.
      </p>

      <p className="text-sm text-muted">
        Source:{" "}
        <a href="https://www.gov.uk/guidance/check-if-youre-eligible-for-making-tax-digital-for-income-tax" rel="noopener">
          GOV.UK: check if you need to use Making Tax Digital for Income Tax
        </a>
        . Rules can change after a Budget, so check GOV.UK for the latest. General information, not tax advice.
      </p>
    </>
  ),
};

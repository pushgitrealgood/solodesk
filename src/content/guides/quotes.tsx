import type { Guide } from "./types";

export const writeAQuote: Guide = {
  slug: "how-to-write-a-quote-clients-accept",
  title: "How to write a quote clients say yes to",
  description:
    "What to put in a quote as a freelancer or sole trader: scope, what's not included, price, deposit, timings and how long it's valid, plus quote vs estimate and how to follow up.",
  metaDescription:
    "What to put in a freelance quote: scope, what's not included, price, deposit, timings and how long it's valid, plus quote vs estimate and following up.",
  published: "2026-12-03",
  updated: "2026-12-03",
  readMins: 5,
  cta: {
    heading: "Quotes clients accept online",
    text: "Send a DeskPop quote as a link. Your client accepts with one click, the project starts and the deposit invoice goes out automatically.",
  },
  body: () => (
    <>
      <p>
        A good quote does two jobs: it wins the work, and it stops arguments later about what was agreed. Clear beats clever. Here&apos;s a structure that works
        for most freelance and small-business jobs.
      </p>

      <h2>Quote or estimate?</h2>
      <p>
        A <strong>quote</strong> is a fixed price for a defined job: if the client accepts, that&apos;s the price. An <strong>estimate</strong> is your best guess
        and can change. If you can&apos;t pin the work down yet, call it an estimate, or quote a fixed first stage and estimate the rest.
      </p>

      <h2>What to include</h2>
      <ol className="space-y-1">
        <li>
          <strong>A short summary</strong> in the client&apos;s words: what they want to achieve, not just what you&apos;ll do.
        </li>
        <li>
          <strong>The scope:</strong> each deliverable as its own line (&ldquo;Logo: 3 initial routes, 2 rounds of changes&rdquo;), with a price per line if it
          helps them choose.
        </li>
        <li>
          <strong>What&apos;s not included:</strong> stock images, printing, copywriting, extra rounds of changes. This line prevents most scope creep.
        </li>
        <li>
          <strong>Price and VAT:</strong> say whether VAT is included or added, or that you&apos;re not VAT registered.
        </li>
        <li>
          <strong>Deposit and payment stages:</strong> 25% to 50% up front is normal for project work, with the rest on delivery or in stages.
        </li>
        <li>
          <strong>Timings:</strong> when you can start, how long it takes, and what you need from them (content, feedback within a few days).
        </li>
        <li>
          <strong>How long the quote is valid:</strong> 14 or 30 days is typical, so you&apos;re not held to an old price.
        </li>
        <li>
          <strong>How to accept:</strong> one obvious next step. A written &ldquo;yes&rdquo; (or an online accept button) is your record of the agreement.
        </li>
      </ol>

      <h2>Pricing tips</h2>
      <ul>
        <li>Offer options (a core package and a bigger one). People like choosing between your prices more than deciding yes or no.</li>
        <li>Price changes and extra rounds up front: &ldquo;Further changes £45 an hour.&rdquo;</li>
        <li>Round numbers look confident. £1,200 reads better than £1,187.50.</li>
      </ul>

      <h2>Follow up</h2>
      <p>
        Send the quote while the conversation is fresh, ideally within a day. If you haven&apos;t heard back in 3 or 4 working days, a short &ldquo;any
        questions?&rdquo; email wins a surprising amount of work. Mention when the quote expires.
      </p>

      <h2>Once they accept</h2>
      <p>Send the deposit invoice straight away and don&apos;t start until it&apos;s paid. Then confirm the start date and what you need from them first.</p>
      <p className="text-sm text-muted">General information, not legal advice. For bigger projects, a short written contract alongside the quote is worth having.</p>
    </>
  ),
};

import type { Guide } from "./types";

export const invoiceRequirements: Guide = {
  slug: "what-to-put-on-an-invoice-uk",
  title: "What to put on an invoice as a UK sole trader",
  description: "The details every UK invoice needs, extra rules for sole traders using a business name and for VAT, sensible payment terms, and a checklist.",
  published: "2026-12-03",
  updated: "2026-12-03",
  readMins: 4,
  tool: { href: "/tools/late-payment-interest-calculator", label: "Invoice paid late? Work out the interest you can add" },
  cta: { heading: "Invoices with everything on, in a minute", text: "DeskPop numbers your invoices, fills in your details and the client's, and sends them with a private link your client can pay from." },
  body: () => (
    <>
      <p>
        An invoice is more than a request for money: it&apos;s the record you and your client use for tax. If you&apos;re not VAT registered, the rules are
        short. Here&apos;s what to include.
      </p>

      <h2>Every invoice needs</h2>
      <ul>
        <li>A unique invoice number, in sequence (INV-0001, INV-0002…). Don&apos;t skip or reuse numbers.</li>
        <li>Your name or business name, address and contact details.</li>
        <li>Your client&apos;s name (or business name) and address.</li>
        <li>The date of the invoice, and the date you did the work or supplied the goods.</li>
        <li>A clear description of what you&apos;re charging for.</li>
        <li>The amount for each item and the total owed.</li>
      </ul>

      <h2>If you trade under a business name</h2>
      <p>
        As a sole trader using a name other than your own (say &ldquo;Bloom Studio&rdquo;), the invoice must also show <strong>your own name</strong> and an
        address where documents can be delivered to you.
      </p>

      <h2>If you&apos;re VAT registered</h2>
      <p>
        You&apos;ll also need your VAT number, the VAT rate and amount for each item, and the total VAT. You must register once your VAT-taxable turnover goes over
        £90,000 in any 12 months.
      </p>

      <h2>Worth adding</h2>
      <ul>
        <li>
          <strong>A due date and payment terms</strong>, e.g. &ldquo;Payment due within 14 days&rdquo;. Without one, business clients have 30 days by law.
        </li>
        <li>
          <strong>How to pay:</strong> bank name, sort code and account number, and a reference (the invoice number) so you can match the payment.
        </li>
        <li>
          <strong>A late payment line:</strong> &ldquo;We charge statutory interest and compensation on late payments under the Late Payment of Commercial Debts
          (Interest) Act 1998.&rdquo;
        </li>
        <li>A purchase order number, if your client gave you one. Big companies often won&apos;t pay without it.</li>
      </ul>

      <h2>Quick checklist</h2>
      <ol className="space-y-1">
        <li>Next number in the sequence?</li>
        <li>Your details and the client&apos;s, right and up to date?</li>
        <li>Invoice date, work date and due date?</li>
        <li>Description and amounts clear enough for someone in their accounts team?</li>
        <li>Bank details and reference?</li>
      </ol>
      <p>Keep a copy of every invoice for at least 5 years after the 31 January Self Assessment deadline for that tax year.</p>

      <p className="text-sm text-muted">
        Source:{" "}
        <a href="https://www.gov.uk/invoicing-and-taking-payment-from-customers" rel="noopener">
          GOV.UK: invoicing and taking payment from customers
        </a>
        . General information, not legal or tax advice.
      </p>
    </>
  ),
};

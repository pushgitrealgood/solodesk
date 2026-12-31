import type { Metadata } from "next";
import Link from "next/link";
import { faqJsonLd, ToolArticle, ToolPage } from "@/components/ToolPage";
import { INVOICE_TEMPLATES } from "@/content/invoice-templates";
import { InvoiceGenerator } from "./InvoiceGenerator";

export const metadata: Metadata = {
  title: "Free invoice generator (UK)",
  description: "Make a proper UK invoice in your browser and save it as a PDF. Free, no sign-up, with VAT if you need it. For sole traders and freelancers.",
  alternates: { canonical: "/tools/invoice-generator" },
};

const FAQS = [
  {
    q: "Is this invoice generator really free?",
    a: "Yes. Fill it in, then use Download PDF / print and choose Save as PDF. There's nothing to sign up for, and your details stay in your browser.",
  },
  {
    q: "What does a UK invoice need to include?",
    a: "A unique invoice number, your name or business name and address, your client's name and address, the date, a description of the work, the amount and the total due. If you're VAT registered, also your VAT number and the VAT charged.",
  },
  {
    q: "Do I need to charge VAT?",
    a: "Only if you're VAT registered. You must register once your taxable turnover goes over £90,000 in a rolling 12 months.",
  },
  {
    q: "How should I number my invoices?",
    a: "Use a simple sequence that never repeats, like INV-001, INV-002. HMRC just needs each number to be unique.",
  },
];

export default function Page() {
  return (
    <ToolPage
      title="Free invoice generator"
      intro={<p>Fill it in, check it on the right, then save it as a PDF to send. Free, no sign-up, and nothing leaves your browser.</p>}
      cta={{
        heading: "Invoices that chase themselves",
        text: "DeskPop numbers your invoices, sends them as a link clients can pay by card, sends reminders when they're late and adds each payment to your tax figures.",
      }}
      jsonLd={faqJsonLd(FAQS)}
    >
      <InvoiceGenerator />
      <ToolArticle>
        <h2>Before you send it</h2>
        <ul>
          <li>Check the client&apos;s name and address are the ones they want on invoices (often their company&apos;s registered name).</li>
          <li>Give a clear due date. 14 or 30 days is normal; agree it before you start the work.</li>
          <li>Include your bank details and a reference, so the payment is easy to match.</li>
        </ul>
        <p>
          More detail in <Link href="/guides/what-to-put-on-an-invoice-uk">what to put on an invoice as a UK sole trader</Link>. If a client pays late, the{" "}
          <Link href="/tools/late-payment-interest-calculator">late payment interest calculator</Link> shows what you can add.
        </p>
        <h2>Invoice templates by trade</h2>
        <p>
          The same generator with example lines for your kind of work:{" "}
          {INVOICE_TEMPLATES.map((t, i) => (
            <span key={t.slug}>
              {i ? ", " : ""}
              <Link href={`/tools/invoice-generator/${t.slug}`}>{t.trade}</Link>
            </span>
          ))}
          .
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

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { faqJsonLd, ToolArticle, ToolPage } from "@/components/ToolPage";
import { INVOICE_TEMPLATES, invoiceTemplate } from "@/content/invoice-templates";
import { InvoiceGenerator } from "../InvoiceGenerator";

export const dynamicParams = false;
export const generateStaticParams = () => INVOICE_TEMPLATES.map((t) => ({ trade: t.slug }));

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export async function generateMetadata({ params }: PageProps<"/tools/invoice-generator/[trade]">): Promise<Metadata> {
  const t = invoiceTemplate((await params).trade);
  if (!t) return {};
  return {
    title: `Free ${t.trade} invoice template (UK)`,
    description: `${cap(t.trade)} invoice template: fill it in online, save it as a PDF. Free, no sign-up, UK format with VAT if you need it.`.slice(0, 160),
    alternates: { canonical: `/tools/invoice-generator/${t.slug}` },
  };
}

export default async function TradeInvoicePage({ params }: PageProps<"/tools/invoice-generator/[trade]">) {
  const t = invoiceTemplate((await params).trade);
  if (!t) notFound();
  const faqs = [
    ...t.faqs,
    { q: "Is this template free?", a: "Yes. Fill it in, then use Download PDF / print and choose Save as PDF. There's nothing to sign up for, and your details stay in your browser." },
  ];
  const others = INVOICE_TEMPLATES.filter((x) => x.slug !== t.slug);
  return (
    <ToolPage
      title={`Free ${t.trade} invoice template`}
      intro={<p>{t.intro} The example lines are just a start – change them to your own.</p>}
      cta={{
        heading: `Invoicing for ${t.plural}, sorted`,
        text: "DeskPop numbers your invoices, sends them as a link your client can open, shows what's paid and what's late, and adds each payment to your Self Assessment figures.",
      }}
      jsonLd={faqJsonLd(faqs)}
    >
      <InvoiceGenerator preset={t.preset} trade={t.slug} />
      <ToolArticle>
        <h2>Tips for {t.trade} invoices</h2>
        <ul>
          {t.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
        <p>
          Every UK invoice needs a few things – see <Link href="/guides/what-to-put-on-an-invoice-uk">what to put on an invoice</Link>. Paid late? The{" "}
          <Link href="/tools/late-payment-interest-calculator">late payment interest calculator</Link> shows what you can add.
        </p>
        <h2>Questions</h2>
        {faqs.map((f) => (
          <div key={f.q}>
            <h3>{f.q}</h3>
            <p>{f.a}</p>
          </div>
        ))}
        <h2>Invoice templates for other trades</h2>
        <p>
          {others.map((o, i) => (
            <span key={o.slug}>
              {i ? " · " : ""}
              <Link href={`/tools/invoice-generator/${o.slug}`}>{cap(o.trade)}</Link>
            </span>
          ))}
          {" · "}
          <Link href="/tools/invoice-generator">Blank invoice</Link>
        </p>
      </ToolArticle>
    </ToolPage>
  );
}

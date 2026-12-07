import type { Metadata } from "next";
import Link from "next/link";
import { ToolPage } from "@/components/ToolPage";

export const metadata: Metadata = {
  title: "Free tools for UK sole traders",
  description: "Free calculators for UK sole traders and freelancers: late payment interest on overdue invoices, and how much tax to put aside.",
  alternates: { canonical: "/tools" },
};

export const TOOLS = [
  { href: "/tools/late-payment-interest-calculator", title: "Late payment interest calculator", text: "The statutory interest and compensation you can add to an overdue business invoice." },
  { href: "/tools/self-employed-tax-calculator", title: "Self-employed tax calculator", text: "Income tax, National Insurance and student loan on your profit, and how much to put aside each month." },
  { href: "/tools/day-rate-calculator", title: "Freelance day rate calculator", text: "The day rate you need to take home the pay you want, after tax, costs and time off." },
  { href: "/tools/invoice-generator", title: "Free invoice generator", text: "Make a proper UK invoice in your browser and save it as a PDF. No sign-up." },
];

const SITE = process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ? process.env.NEXT_PUBLIC_SITE_URL : "https://deskpop.co.uk";

/** Structured data: the free tools as a list. */
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "Free tools for UK sole traders",
  url: `${SITE}/tools`,
  mainEntity: { "@type": "ItemList", itemListElement: TOOLS.map((t, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}${t.href}`, name: t.title })) },
};

export default function Tools() {
  return (
    <ToolPage
      jsonLd={jsonLd}
      title="Free tools for sole traders"
      intro={<p>Quick calculators for the money side of working for yourself. Free, nothing to sign up for.</p>}
      cta={{ heading: "Clients, invoices and tax in one place", text: "DeskPop gives each client a page, sends quotes they accept online, chases late invoices and keeps your tax figures up to date." }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {TOOLS.map((t) => (
          <Link key={t.href} href={t.href} className="block rounded-md border border-line p-5 hover:bg-paper">
            <p className="font-semibold text-brand">{t.title}</p>
            <p className="mt-1 text-sm text-muted">{t.text}</p>
          </Link>
        ))}
      </div>
    </ToolPage>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ToolPage } from "@/components/ToolPage";
import { GUIDES } from "@/content/guides";
import { date } from "@/lib/format";

export const metadata: Metadata = {
  title: "Guides for UK sole traders and freelancers",
  description: "Plain-English guides on invoicing, quotes, late payment, tax and Making Tax Digital for UK sole traders and freelancers.",
  alternates: { canonical: "/guides" },
};

const SITE = process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ? process.env.NEXT_PUBLIC_SITE_URL : "https://deskpop.co.uk";

/** Structured data: the guides as a list (helps search engines see the collection). */
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "Guides for UK sole traders and freelancers",
  url: `${SITE}/guides`,
  mainEntity: { "@type": "ItemList", itemListElement: GUIDES.map((g, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/guides/${g.slug}`, name: g.title })) },
};

export default function Guides() {
  return (
    <ToolPage
      jsonLd={jsonLd}
      title="Guides for sole traders"
      intro={<p>Plain-English guides to the business side of working for yourself in the UK: getting paid, quotes, clients and tax.</p>}
      cta={{ heading: "Clients, invoices and tax in one place", text: "DeskPop gives each client a page, sends quotes they accept online, chases late invoices and keeps your tax figures up to date." }}
    >
      <ul className="grid gap-x-10 border-t border-line md:grid-cols-2">
        {GUIDES.map((g) => (
          <li key={g.slug} className="border-b border-line py-5">
            <Link href={`/guides/${g.slug}`} className="text-lg font-semibold text-ink hover:text-brand">
              {g.title}
            </Link>
            <p className="mt-1 text-sm text-muted">{g.description}</p>
            <p className="mt-1 text-xs text-muted">
              {date(g.updated)} · {g.readMins} min read
            </p>
          </li>
        ))}
      </ul>
    </ToolPage>
  );
}

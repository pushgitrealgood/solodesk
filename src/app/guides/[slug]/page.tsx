import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ToolArticle, ToolPage } from "@/components/ToolPage";
import { GUIDES, guide } from "@/content/guides";
import { date } from "@/lib/format";

const SITE = process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ? process.env.NEXT_PUBLIC_SITE_URL : "https://deskpop.co.uk";

export const dynamicParams = false;
export const generateStaticParams = () => GUIDES.map((g) => ({ slug: g.slug }));

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const g = guide((await params).slug);
  if (!g) return {};
  const title = g.seoTitle ?? g.title;
  const description = g.metaDescription ?? g.description;
  return {
    title,
    description,
    alternates: { canonical: `/guides/${g.slug}` },
    // the guide's own card image comes from ./opengraph-image.tsx
    openGraph: { type: "article", siteName: "DeskPop", locale: "en_GB", title, description, url: `/guides/${g.slug}`, publishedTime: g.published, modifiedTime: g.updated },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  const g = guide((await params).slug);
  if (!g) notFound();
  const Body = g.body;
  const more = GUIDES.filter((x) => x.slug !== g.slug).slice(0, 3);
  const url = `${SITE}/guides/${g.slug}`;
  return (
    <ToolPage
      narrow
      title={g.title}
      intro={
        <p className="text-sm">
          <Link href="/guides" className="hover:text-ink">
            Guides
          </Link>{" "}
          · Updated {date(g.updated)} · {g.readMins} min read
        </p>
      }
      cta={g.cta}
      jsonLd={[
        {
          "@context": "https://schema.org",
          "@type": "Article",
          headline: g.title,
          description: g.description,
          datePublished: g.published,
          dateModified: g.updated,
          mainEntityOfPage: url,
          author: { "@type": "Organization", name: "DeskPop", url: SITE },
          publisher: { "@type": "Organization", name: "DeskPop", url: SITE },
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Guides", item: `${SITE}/guides` },
            { "@type": "ListItem", position: 2, name: g.title, item: url },
          ],
        },
      ]}
    >
      <ToolArticle>
        <Body />
        {g.tool && (
          <p className="rounded-md bg-paper p-4 font-medium">
            <Link href={g.tool.href}>{g.tool.label} →</Link>
          </p>
        )}
      </ToolArticle>
      <nav aria-label="More guides" className="mt-10 max-w-3xl">
        <p className="text-sm font-semibold">More guides</p>
        <ul className="mt-2 space-y-1.5 text-sm">
          {more.map((m) => (
            <li key={m.slug}>
              <Link href={`/guides/${m.slug}`} className="text-brand hover:underline">
                {m.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </ToolPage>
  );
}

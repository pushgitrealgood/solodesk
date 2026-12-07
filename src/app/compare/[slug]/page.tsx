import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ToolArticle, ToolPage } from "@/components/ToolPage";
import { COMPARISONS, comparison } from "@/content/compare";
import { date } from "@/lib/format";
import { PLANS } from "@/lib/plans";

export const dynamicParams = false;
export const generateStaticParams = () => COMPARISONS.map((c) => ({ slug: c.slug }));

export async function generateMetadata({ params }: PageProps<"/compare/[slug]">): Promise<Metadata> {
  const c = comparison((await params).slug);
  if (!c) return {};
  return { title: c.title, description: c.description, alternates: { canonical: `/compare/${c.slug}` } };
}

export default async function ComparePage({ params }: PageProps<"/compare/[slug]">) {
  const c = comparison((await params).slug);
  if (!c) notFound();
  const others = COMPARISONS.filter((x) => x.slug !== c.slug);
  return (
    <ToolPage
      narrow
      title={c.title}
      intro={<p>{c.intro}</p>}
      cta={{ heading: "Try DeskPop free", text: `Free for up to 3 clients, then Solo from £${PLANS.solo.monthly} a month or Pro from £${PLANS.pro.monthly}, with a 14-day free trial.` }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {[c.them, c.us].map((col, i) => (
          <div key={col.heading} className={`rounded-md border p-5 ${i ? "border-brand/40 bg-brand-soft/40" : "border-line"}`}>
            <p className="font-semibold">{col.heading}</p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
              {col.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <ToolArticle>
        <h2>What&apos;s different</h2>
        {c.differences.map((d) => (
          <div key={d.heading}>
            <h3>{d.heading}</h3>
            <p>{d.text}</p>
          </div>
        ))}
        {c.both && (
          <>
            <h2>Can you use both?</h2>
            <p>{c.both}</p>
          </>
        )}
        <h2>Prices</h2>
        <p>
          DeskPop: Free for up to 3 clients; Solo £{PLANS.solo.monthly} a month (£{PLANS.solo.yearly} a year); Pro £{PLANS.pro.monthly} a month (£{PLANS.pro.yearly} a
          year). For {c.name}, see{" "}
          <a href={c.pricing} rel="nofollow noopener" target="_blank">
            their pricing page
          </a>
          , as plans change.
        </p>
        <p className="text-sm text-muted">
          Written by DeskPop, so we&apos;re not neutral, but we&apos;ve tried to be fair. {c.name} is a trademark of its owner. Last checked {date(c.updated)}. Spotted
          something out of date? Email hello@deskpop.co.uk.
        </p>
        <h2>Other comparisons</h2>
        <ul>
          {others.map((o) => (
            <li key={o.slug}>
              <Link href={`/compare/${o.slug}`}>{o.title}</Link>
            </li>
          ))}
        </ul>
      </ToolArticle>
    </ToolPage>
  );
}

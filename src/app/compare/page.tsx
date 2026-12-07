import type { Metadata } from "next";
import Link from "next/link";
import { ToolPage } from "@/components/ToolPage";
import { COMPARISONS } from "@/content/compare";

export const metadata: Metadata = {
  title: "DeskPop compared",
  description: "How DeskPop compares with FreeAgent, Bonsai, HoneyBook and Dubsado for UK sole traders and freelancers: what each is for, fairly.",
  alternates: { canonical: "/compare" },
};

export default function Compare() {
  return (
    <ToolPage
      title="DeskPop compared"
      intro={<p>How DeskPop differs from other tools UK sole traders look at, and when one of them might suit you better.</p>}
      cta={{ heading: "Try DeskPop free", text: "Free for up to 3 clients. Quotes clients accept online, design approvals, invoices and your tax figures in one place." }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {COMPARISONS.map((c) => (
          <Link key={c.slug} href={`/compare/${c.slug}`} className="block rounded-md border border-line p-5 hover:bg-paper">
            <p className="font-semibold text-brand">{c.title}</p>
            <p className="mt-1 text-sm text-muted">{c.description}</p>
          </Link>
        ))}
      </div>
    </ToolPage>
  );
}

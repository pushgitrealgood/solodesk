import Link from "next/link";
import type { ReactNode } from "react";
import { LegalFooter } from "./Legal";
import { Logo } from "./Logo";

/** The public free tools: a calculator up top, the explanation underneath, and a nudge to DeskPop. */
export function ToolPage({ title, intro, children, cta, jsonLd }: { title: string; intro: ReactNode; children: ReactNode; cta: { heading: string; text: string }; jsonLd?: object }) {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-4">
        <Logo />
        <nav className="flex items-center gap-4 text-sm font-medium">
          <Link href="/tools" className="text-muted hover:text-ink">
            Free tools
          </Link>
          <Link href="/login" className="text-muted hover:text-ink">
            Sign in
          </Link>
          <Link href="/login" className="btn py-1">
            Start free
          </Link>
        </nav>
      </header>
      <main className="mx-auto max-w-3xl px-4 pt-6 pb-16">
        <h1 className="text-3xl font-semibold tracking-tight text-balance">{title}</h1>
        <div className="mt-2 text-[15px] leading-relaxed text-muted">{intro}</div>
        <div className="mt-6">{children}</div>
        <aside className="mt-10 rounded-md border border-line bg-paper p-5">
          <p className="text-lg font-semibold">{cta.heading}</p>
          <p className="mt-1 text-sm text-muted">{cta.text}</p>
          <Link href="/login" className="btn mt-3 inline-flex">
            Start free
          </Link>
        </aside>
      </main>
      <LegalFooter />
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
    </div>
  );
}

/** The explanation under a calculator: plain headings and paragraphs. */
export function ToolArticle({ children }: { children: ReactNode }) {
  return <article className="mt-10 space-y-4 text-[15px] leading-relaxed [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_a]:text-brand [&_a]:underline">{children}</article>;
}

export const faqJsonLd = (faqs: { q: string; a: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

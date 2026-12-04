import Link from "next/link";
import type { ReactNode } from "react";
import { LegalFooter } from "./Legal";
import { Logo } from "./Logo";

/** The public free tools: a calculator up top, the explanation underneath, and a nudge to DeskPop. */
/** `narrow`: the sign-up box keeps to reading width (guides, where the article above it does too). */
export function ToolPage({ title, intro, children, cta, jsonLd, narrow = false }: { title: string; intro: ReactNode; children: ReactNode; cta: { heading: string; text: string }; jsonLd?: object | object[]; narrow?: boolean }) {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4">
        <Logo />
        <nav className="flex items-center gap-4 text-sm font-medium">
          <Link href="/tools" className="hidden text-muted hover:text-ink sm:inline">
            Free tools
          </Link>
          <Link href="/guides" className="hidden text-muted hover:text-ink sm:inline">
            Guides
          </Link>
          <Link href="/login" className="text-muted hover:text-ink">
            Sign in
          </Link>
          <Link href="/login" className="btn py-1">
            Start free
          </Link>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 pt-6 pb-16 sm:pt-10">
        <h1 className="max-w-3xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h1>
        <div className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">{intro}</div>
        <div className="mt-6">{children}</div>
        <aside className={`mt-10 rounded-md ${narrow ? "max-w-3xl " : ""} border border-line bg-paper p-5`}>
          <p className="text-lg font-semibold">{cta.heading}</p>
          <p className="mt-1 text-sm text-muted">{cta.text}</p>
          <Link href="/login" className="btn mt-3 inline-flex">
            Start free
          </Link>
        </aside>
      </main>
      <LegalFooter />
      {[jsonLd ?? []].flat().map((ld, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      ))}
    </div>
  );
}

/** The explanation under a calculator: plain headings and paragraphs. */
export function ToolArticle({ children }: { children: ReactNode }) {
  return <article className="mt-10 max-w-3xl space-y-4 text-[15px] leading-relaxed [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_a]:text-brand [&_a]:underline [&_li]:ml-5 [&_ol>li]:list-decimal [&_ul>li]:list-disc">{children}</article>;
}

export const faqJsonLd = (faqs: { q: string; a: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

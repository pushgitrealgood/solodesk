import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./Logo";

/** Who runs DeskPop (shown on Terms, Privacy and Cookies). Override with NEXT_PUBLIC_LEGAL_* env vars. */
export const OPERATOR = {
  /** Your legal name (e.g. "Jane Smith, trading as DeskPop") or company name. Shown only once set. */
  name: process.env.NEXT_PUBLIC_LEGAL_NAME || "",
  /** Shown only once set (a virtual office address is fine). */
  address: process.env.NEXT_PUBLIC_LEGAL_ADDRESS || "",
  /** Shown only once registered with the ICO. */
  ico: process.env.NEXT_PUBLIC_ICO_NUMBER || "",
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "hello@deskpop.co.uk",
};
export const LEGAL_UPDATED = "3 December 2026";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
        <Logo />
        <Link href="/login" className="text-sm font-medium text-muted hover:text-ink">
          Sign in
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-4 pt-6 pb-16">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted">Last updated {LEGAL_UPDATED}</p>
        <div className="mt-8 space-y-4 text-[15px] leading-relaxed [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_a]:text-brand [&_a]:underline">{children}</div>
      </main>
      <LegalFooter />
    </div>
  );
}

export function LegalFooter() {
  return (
    <footer className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-5 text-xs text-muted">
      <span>© {new Date().getFullYear()} DeskPop · For sole traders in the UK. Tax figures are estimates to help you plan, not tax advice.</span>
      <nav className="flex flex-wrap gap-4">
        <Link href="/tools" className="hover:text-ink">
          Free tools
        </Link>
        <Link href="/guides" className="hover:text-ink">
          Guides
        </Link>
        <Link href="/compare" className="hover:text-ink">
          Compare
        </Link>
        <Link href="/affiliates" className="hover:text-ink">
          Affiliates
        </Link>
        <Link href="/terms" className="hover:text-ink">
          Terms
        </Link>
        <Link href="/privacy" className="hover:text-ink">
          Privacy
        </Link>
        <Link href="/cookies" className="hover:text-ink">
          Cookies
        </Link>
        <a href={`mailto:${OPERATOR.email}`} className="hover:text-ink">
          Contact
        </a>
      </nav>
    </footer>
  );
}

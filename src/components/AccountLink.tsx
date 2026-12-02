"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** The sidebar's business / Account link, highlighted on any Account page. */
export function AccountLink({ children }: { children: ReactNode }) {
  const path = usePathname();
  const active = ["/app/settings", "/app/billing", "/app/export"].some((p) => path.startsWith(p));
  return (
    <Link
      href="/app/settings"
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm md:py-1.5 ${active ? "bg-white font-semibold text-ink shadow-[0_0_0_1px_var(--color-line)]" : "text-muted hover:bg-white/70 hover:text-ink"}`}
    >
      {children}
    </Link>
  );
}

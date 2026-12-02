"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

/** "← Back" that returns to the page you came from in the app (e.g. a project's Invoices tab); otherwise goes to `fallback`. */
export function BackLink({ fallback, children }: { fallback: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <Link
      href={fallback}
      onClick={(e) => {
        const ref = typeof document !== "undefined" ? document.referrer : "";
        if (ref && new URL(ref).origin === window.location.origin && new URL(ref).pathname.startsWith("/app") && window.history.length > 1) {
          e.preventDefault();
          router.back();
        }
      }}
      className="text-sm text-muted hover:text-ink"
    >
      {children}
    </Link>
  );
}

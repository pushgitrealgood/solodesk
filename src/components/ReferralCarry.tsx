"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const PUBLIC = /^\/($|login|tools|guides|affiliates|terms|privacy|cookies)/;

/**
 * Keeps an invite / partner code (?via=…) in the address while a visitor clicks around the public site, so it reaches
 * the sign-in form. No cookie or storage: it only lives in the links.
 */
export function ReferralCarry() {
  const router = useRouter();
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const via = new URLSearchParams(location.search).get("via");
      if (!via || !PUBLIC.test(location.pathname)) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.hasAttribute("download")) return;
      const to = new URL(a.href, location.href);
      if (to.origin !== location.origin || !PUBLIC.test(to.pathname) || to.searchParams.has("via")) return;
      to.searchParams.set("via", via);
      const href = to.pathname + to.search + to.hash;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank") {
        a.href = href; // new tab / window: let the browser open the updated link
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      router.push(href);
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [router]);
  return null;
}

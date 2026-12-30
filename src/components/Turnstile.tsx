"use client";

import { useEffect, useRef } from "react";

/**
 * Cloudflare Turnstile, the bot check Supabase asks for on email sign-ups and sign-ins (Auth → Bot protection).
 * Shown only when NEXT_PUBLIC_TURNSTILE_SITE_KEY is set, so it can go live before the check is switched on.
 * Each token works once: change `resetKey` after a failed attempt to get a fresh one.
 */

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

export const turnstileKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

const api = () => (window as unknown as { turnstile?: TurnstileApi }).turnstile;

let loading: Promise<void> | null = null;
function loadScript() {
  if (api()) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      reject(new Error("Turnstile didn't load"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

export function Turnstile({ onToken, resetKey }: { onToken: (token: string) => void; resetKey?: unknown }) {
  const el = useRef<HTMLDivElement>(null);
  const id = useRef<string | null>(null);
  const cb = useRef(onToken);
  useEffect(() => {
    cb.current = onToken;
  });

  useEffect(() => {
    if (!turnstileKey) return;
    let gone = false;
    loadScript()
      .then(() => {
        const t = api();
        if (gone || !el.current || !t) return;
        id.current = t.render(el.current, {
          sitekey: turnstileKey,
          size: "flexible",
          callback: (token: string) => cb.current(token),
          "expired-callback": () => cb.current(""),
          "error-callback": () => cb.current(""),
        });
      })
      .catch(() => {});
    return () => {
      gone = true;
      if (id.current) api()?.remove(id.current);
      id.current = null;
    };
  }, []);

  useEffect(() => {
    if (resetKey === undefined || !id.current) return;
    cb.current("");
    api()?.reset(id.current);
  }, [resetKey]);

  if (!turnstileKey) return null;
  return <div ref={el} className="min-h-[65px]" />;
}


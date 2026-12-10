"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useSyncExternalStore } from "react";
import { ADS, ADS_LABELS, CONSENT_NAMES, CONSENT_ON, GA, GOOGLE_ON, PLAUSIBLE, PLAUSIBLE_SRC, UET } from "@/lib/analytics";

/**
 * Site analytics, off until configured:
 *  - Plausible (NEXT_PUBLIC_PLAUSIBLE_DOMAIN): cookieless, no consent needed.
 *  - Google Analytics 4 (NEXT_PUBLIC_GA_ID) and/or Google Ads (NEXT_PUBLIC_GOOGLE_ADS_ID, with conversion labels
 *    NEXT_PUBLIC_ADS_LABEL_SIGNUP / NEXT_PUBLIC_ADS_LABEL_UPGRADE): these set cookies, so nothing loads until the visitor
 *    accepts in the banner.
 *  - Microsoft Advertising UET (NEXT_PUBLIC_MS_UET_ID): sets cookies too, so also only after consent. Page views are sent by
 *    hand (public pages only) and sign_up / upgrade as events, for conversion goals on those event actions.
 * Client pages, quote / invoice / pay links and the calendar feed are never tracked: their addresses hold private tokens.
 * Inside the app only events are sent (sign-up, upgrade), never page addresses.
 */
const CONSENT_KEY = "dp_consent";

const PRIVATE = /^\/(p|q|i|pay|cal|auth)(\/|$)/;
const IN_APP = /^\/app(\/|$)/;
/** The only events sent from inside the app. */
const APP_EVENTS = ["sign_up", "upgrade"];

type Win = Window & { plausible?: ((e: string, o?: object) => void) & { q?: unknown[] }; dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void; uetq?: unknown[] };

const consented = () => typeof localStorage !== "undefined" && localStorage.getItem(CONSENT_KEY) === "yes";

/** Send an event (e.g. "sign_up", "upgrade", "calculator_used") to whichever analytics are on. */
export function track(event: string, props?: Record<string, string | number>) {
  if (typeof window === "undefined" || PRIVATE.test(location.pathname)) return;
  const w = window as Win;
  if (PLAUSIBLE) w.plausible?.(event, props ? { props } : undefined);
  if (GOOGLE_ON && consented() && w.gtag) {
    if (GA) w.gtag("event", event, props ?? {});
    const label = ADS_LABELS[event];
    if (ADS && label) w.gtag("event", "conversion", { send_to: `${ADS}/${label}` });
  }
  if (UET && consented()) (w.uetq = w.uetq || []).push("event", event, props ?? {});
}

function pageview(path: string) {
  const w = window as Win;
  if (PLAUSIBLE) w.plausible?.("pageview", { u: location.origin + path });
  if (GA && consented() && w.gtag) w.gtag("event", "page_view", { page_location: location.origin + path, page_title: document.title });
  if (UET && consented()) (w.uetq = w.uetq || []).push("event", "page_view", { page_path: path });
}

// the visitor's cookie choice, read from localStorage ("server" while rendering on the server, so no banner flashes)
const CONSENT_EVENT = "dp-consent";
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener(CONSENT_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(CONSENT_EVENT, cb);
  };
};
const readConsent = () => (localStorage.getItem(CONSENT_KEY) as "yes" | "no" | null) ?? "unset";

export function Analytics() {
  const path = usePathname() ?? "/";
  const google = useSyncExternalStore(subscribe, readConsent, () => "server" as const);
  const isPrivate = PRIVATE.test(path);

  // page views on public pages only (the app's addresses aren't sent)
  useEffect(() => {
    if (isPrivate || IN_APP.test(path)) return;
    const t = setTimeout(() => pageview(path), 50);
    return () => clearTimeout(t);
  }, [path, isPrivate, google]);

  if (isPrivate) return null;
  const decide = (v: "yes" | "no") => {
    localStorage.setItem(CONSENT_KEY, v);
    window.dispatchEvent(new Event(CONSENT_EVENT));
  };

  return (
    <>
      {PLAUSIBLE && (
        <>
          <Script id="plausible-init" strategy="afterInteractive">
            {`window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};` +
              // page views are sent by hand (public pages only); client links send nothing; inside the app only
              // sign-up / upgrade, recorded as plain /app (the script's own form, link and download tracking is cut there)
              `plausible.init({autoCapturePageviews:false,transformRequest:function(r){var p=location.pathname;` +
              `if(${PRIVATE}.test(p))return null;` +
              `if(${IN_APP}.test(p)){if(${JSON.stringify(APP_EVENTS)}.indexOf(r.n)<0)return null;r.u=location.origin+"/app"}return r}})`}
          </Script>
          <Script src={PLAUSIBLE_SRC} data-domain={PLAUSIBLE} strategy="afterInteractive" />
        </>
      )}
      {GOOGLE_ON && google === "yes" && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA || ADS}`} strategy="afterInteractive" />
          <Script id="gtag-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());` +
              (GA ? `gtag('config','${GA}',{send_page_view:false});` : "") +
              (ADS ? `gtag('config','${ADS}');` : "")}
          </Script>
        </>
      )}
      {UET && google === "yes" && (
        <Script id="uet-init" strategy="afterInteractive">
          {`(function(w,d,t,r,u){var f,n,i;w[u]=w[u]||[],f=function(){var o={ti:${JSON.stringify(UET)},enableAutoSpaTracking:false,disableAutoPageView:true};` +
            `o.q=w[u],w[u]=new UET(o)},n=d.createElement(t),n.src=r,n.async=1,n.onload=n.onreadystatechange=function(){var s=this.readyState;` +
            `s&&s!=="loaded"&&s!=="complete"||(f(),n.onload=n.onreadystatechange=null)},i=d.getElementsByTagName(t)[0],i.parentNode.insertBefore(n,i)})` +
            `(window,document,"script","https://bat.bing.net/bat.js?ti=${encodeURIComponent(UET)}","uetq");` +
            // consent mode as Microsoft sets it out: default denied, then granted. The tag only loads after "Accept"
            `window.uetq=window.uetq||[];window.uetq.push("consent","default",{ad_storage:"denied"});` +
            `window.uetq.push("consent","update",{ad_storage:"granted"});`}
        </Script>
      )}
      {CONSENT_ON && google === "unset" && (
        <div role="dialog" aria-label="Cookies" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-md border border-line bg-white p-4 text-sm shadow-lg">
          <p>
            Can we use cookies to see how people find DeskPop ({CONSENT_NAMES})? Nothing is shared from inside your account.{" "}
            <a href="/cookies" className="link">
              Cookies
            </a>
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" className="btn py-1" onClick={() => decide("yes")}>
              Accept
            </button>
            <button type="button" className="btn-quiet py-1" onClick={() => decide("no")}>
              No thanks
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/** Fires an event once when the page loads with ?<param>=1 (e.g. after signing up), then tidies the address. */
export function TrackOnLoad({ event, param, props }: { event: string; param: string; props?: Record<string, string | number> }) {
  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.get(param) !== "1") return;
    const key = `dp_tracked_${event}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    // give the analytics scripts a moment to load (Plausible queues anyway)
    const t = setTimeout(() => track(event, props), 1200);
    url.searchParams.delete(param);
    history.replaceState(null, "", url.pathname + url.search + url.hash);
    return () => clearTimeout(t);
  }, [event, param, props]);
  return null;
}

/** Analytics settings (see components/Analytics.tsx). Shared by server pages (cookies policy) and the browser. */
export const PLAUSIBLE = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN || "";
/** The site's own Plausible script (plausible.io/js/pa-….js, from Plausible's "Site installation"). */
export const PLAUSIBLE_SRC = process.env.NEXT_PUBLIC_PLAUSIBLE_SRC || "https://plausible.io/js/script.manual.js";
export const GA = process.env.NEXT_PUBLIC_GA_ID || "";
export const ADS = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || "";
export const ADS_LABELS: Record<string, string | undefined> = {
  sign_up: process.env.NEXT_PUBLIC_ADS_LABEL_SIGNUP,
  upgrade: process.env.NEXT_PUBLIC_ADS_LABEL_UPGRADE,
};
/** Google Analytics or Google Ads is on: these set cookies, so they need consent. */
export const GOOGLE_ON = !!(GA || ADS);

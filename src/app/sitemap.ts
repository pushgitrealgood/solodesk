import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ? process.env.NEXT_PUBLIC_SITE_URL : "https://deskpop.co.uk";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/tools`, changeFrequency: "monthly", priority: 0.6 },
    ...["late-payment-interest-calculator", "self-employed-tax-calculator"].map((p) => ({ url: `${SITE}/tools/${p}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...["terms", "privacy", "cookies"].map((p) => ({ url: `${SITE}/${p}`, changeFrequency: "yearly" as const, priority: 0.3 })),
  ];
}

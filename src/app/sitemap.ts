import type { MetadataRoute } from "next";
import { GUIDES } from "@/content/guides";

const SITE = process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ? process.env.NEXT_PUBLIC_SITE_URL : "https://deskpop.co.uk";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/tools`, changeFrequency: "monthly", priority: 0.6 },
    ...["late-payment-interest-calculator", "self-employed-tax-calculator"].map((p) => ({ url: `${SITE}/tools/${p}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${SITE}/guides`, changeFrequency: "weekly", priority: 0.6 },
    ...GUIDES.map((g) => ({ url: `${SITE}/guides/${g.slug}`, lastModified: g.updated, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...["affiliates", "terms", "privacy", "cookies"].map((p) => ({ url: `${SITE}/${p}`, changeFrequency: "yearly" as const, priority: 0.3 })),
  ];
}

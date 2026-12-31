import type { MetadataRoute } from "next";
import { COMPARISONS } from "@/content/compare";
import { GUIDES } from "@/content/guides";
import { INVOICE_TEMPLATES } from "@/content/invoice-templates";

const SITE = process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ? process.env.NEXT_PUBLIC_SITE_URL : "https://deskpop.co.uk";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/tools`, changeFrequency: "monthly", priority: 0.6 },
    ...["late-payment-interest-calculator", "self-employed-tax-calculator", "day-rate-calculator", "invoice-generator"].map((p) => ({ url: `${SITE}/tools/${p}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...INVOICE_TEMPLATES.map((t) => ({ url: `${SITE}/tools/invoice-generator/${t.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: `${SITE}/guides`, changeFrequency: "weekly", priority: 0.6 },
    ...GUIDES.map((g) => ({ url: `${SITE}/guides/${g.slug}`, lastModified: g.updated, changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: `${SITE}/compare`, changeFrequency: "monthly", priority: 0.5 },
    ...COMPARISONS.map((c) => ({ url: `${SITE}/compare/${c.slug}`, lastModified: c.updated, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...["affiliates", "terms", "privacy", "cookies"].map((p) => ({ url: `${SITE}/${p}`, changeFrequency: "yearly" as const, priority: 0.3 })),
  ];
}

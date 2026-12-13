import type { MetadataRoute } from "next";
import { getAllComparisonPairs } from "@/lib/calculator";

export const dynamic = "force-static";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://scrapebench.dev";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pairs = getAllComparisonPairs();

  return [
    {
      url: `${SITE_URL}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/benchmarks/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/compare/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...pairs.map((pair) => ({
      url: `${SITE_URL}/compare/${pair.slug}/`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getAllComparisonPairs, PROVIDERS } from "@/lib/calculator";

export const metadata: Metadata = {
  title: "All 66 Web Scraping & AI Data API Comparisons (2026) | ScrapeBench",
  description:
    "Browse 66 side-by-side pricing, anti-bot reliability, and MCP comparisons across Firecrawl, Bright Data, Apify, ZenRows, ScrapingBee, Oxylabs, Jina Reader, Tavily, and Crawl4AI.",
};

export default function CompareIndexPage() {
  const pairs = getAllComparisonPairs();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="max-w-3xl">
        <Link
          href="/"
          className="text-xs font-medium text-emerald-400 hover:underline"
        >
          ← Back to Interactive Cost Calculator
        </Link>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white">
          All {pairs.length} Head-to-Head Scraping API Comparisons
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Every pair across {PROVIDERS.length} AI extraction, anti-bot unlocker,
          and self-hosted scraping options—precomputed across 4 real workload
          scenarios.
        </p>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {pairs.map((pair) => (
          <Link
            key={pair.slug}
            href={`/compare/${pair.slug}/`}
            className="group flex items-center justify-between rounded-xl border border-slate-800 bg-[#0e1422] px-4 py-3.5 transition hover:border-emerald-500/50 hover:bg-slate-900/70"
          >
            <div>
              <div className="text-sm font-semibold text-white group-hover:text-emerald-300">
                {pair.a.name} vs {pair.b.name}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                {pair.a.category} vs {pair.b.category}
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-emerald-400" />
          </Link>
        ))}
      </div>
    </div>
  );
}

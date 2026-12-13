import Link from "next/link";
import { ArrowRight, BarChart3, Code2, ShieldCheck } from "lucide-react";
import CalculatorApp from "@/components/CalculatorApp";
import { getAllComparisonPairs } from "@/lib/calculator";

const FEATURED_SLUGS = [
  "firecrawl-vs-bright-data",
  "firecrawl-vs-apify",
  "bright-data-vs-oxylabs",
  "zenrows-vs-scrapingbee",
  "firecrawl-vs-jina-reader",
  "firecrawl-vs-crawl4ai-self-hosted",
  "apify-vs-bright-data",
  "zenrows-vs-scraperapi",
  "bright-data-vs-crawl4ai-self-hosted",
];

export default function HomePage() {
  const allPairs = getAllComparisonPairs();
  const featuredPairs = FEATURED_SLUGS.map((slug) =>
    allPairs.find((p) => p.slug === slug)
  ).filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="pb-12">
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-10 pt-12 sm:px-6 sm:pt-16">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            12 Scraping &amp; AI Extraction APIs · Hidden Multipliers Exposed
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
            Calculate Real{" "}
            <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
              AI Web Scraping &amp; Proxy
            </span>{" "}
            Costs Before You Burn Credits
          </h1>

          <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
            Scraping APIs hide 5x–75x multipliers behind JS rendering,
            residential proxies, and JSON extraction. Dial in your exact monthly
            volume and target anti-bot difficulty to see real normalized monthly
            bills—plus the exact break-even point for self-hosting{" "}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-sm text-emerald-300">
              Crawl4AI
            </code>
            .
          </p>
        </div>
      </section>

      {/* Interactive Calculator */}
      <CalculatorApp />

      {/* Programmatic Comparisons Showcase */}
      <section className="mx-auto mt-16 max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Popular Head-to-Head Comparisons
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Side-by-side multi-scenario cost tables, anti-bot success rates,
              and ready-to-run Python snippets.
            </p>
          </div>
          <Link
            href="/compare/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 hover:text-emerald-300"
          >
            Browse all {allPairs.length} comparisons
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {featuredPairs.map((pair) => (
            <Link
              key={pair.slug}
              href={`/compare/${pair.slug}/`}
              className="group rounded-xl border border-slate-800 bg-[#0e1422] p-4 transition hover:border-emerald-500/50 hover:bg-slate-900/70"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white group-hover:text-emerald-300">
                  {pair.a.name} vs {pair.b.name}
                </span>
                <ArrowRight className="h-4 w-4 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-emerald-400" />
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Compare 10k to 500k monthly bills, JS/WAF multipliers, MCP
                support &amp; Python code.
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Methodology */}
      <section
        id="methodology"
        className="mx-auto mt-16 max-w-6xl px-4 sm:px-6"
      >
        <div className="rounded-2xl border border-slate-800 bg-[#0e1422] p-6 sm:p-8">
          <h2 className="text-xl font-bold text-white">
            Open Normalization &amp; Benchmark Methodology
          </h2>
          <div className="mt-5 grid gap-6 md:grid-cols-3">
            <div className="space-y-2">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <BarChart3 className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-semibold text-white">
                Normalized True Bill Math
              </h3>
              <p className="text-xs leading-relaxed text-slate-400">
                We convert heterogeneous billing models (credits, compute units,
                GB proxy bandwidth, output tokens, and pay-per-success tiers)
                into one comparable monthly USD total—automatically picking each
                vendor&apos;s cheapest plan + overage combination.
              </p>
            </div>
            <div className="space-y-2">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-semibold text-white">
                Automated Reproducible Benchmarks
              </h3>
              <p className="text-xs leading-relaxed text-slate-400">
                Our open Python harness tests four target tiers (Static HTML,
                React/SPA, Cloudflare WAF, Hard E-Commerce) to measure real
                success rates, P50/P95 latency, and Markdown cleanliness for LLM
                RAG ingestion.
              </p>
            </div>
            <div className="space-y-2">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400">
                <Code2 className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-semibold text-white">
                Zero Pay-to-Rank Bias
              </h3>
              <p className="text-xs leading-relaxed text-slate-400">
                Every provider—including open-source self-hosted Crawl4AI—is
                ranked purely by deterministic cost and reliability thresholds.
                Affiliate partnerships never influence table order.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

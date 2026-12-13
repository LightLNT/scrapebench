import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, CheckCircle2, XCircle } from "lucide-react";
import {
  BENCHMARKS,
  calculateProviderCost,
  Difficulty,
  formatCurrency,
  getAllComparisonPairs,
  getComparisonPairBySlug,
  OutputFormat,
} from "@/lib/calculator";

interface PageProps {
  params: Promise<{ slug: string }>;
}

const SCENARIOS: {
  label: string;
  monthlyPages: number;
  difficulty: Difficulty;
  outputFormat: OutputFormat;
}[] = [
  {
    label: "10k Static Docs (RAG Markdown)",
    monthlyPages: 10000,
    difficulty: "static",
    outputFormat: "markdown",
  },
  {
    label: "50k Dynamic JS / SPA Pages",
    monthlyPages: 50000,
    difficulty: "js",
    outputFormat: "markdown",
  },
  {
    label: "100k Cloudflare / Anti-Bot Pages",
    monthlyPages: 100000,
    difficulty: "antibot",
    outputFormat: "markdown",
  },
  {
    label: "250k Hard E-Commerce (JSON Extract)",
    monthlyPages: 250000,
    difficulty: "stealth",
    outputFormat: "json",
  },
];

export function generateStaticParams() {
  return getAllComparisonPairs().map((pair) => ({
    slug: pair.slug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const pair = getComparisonPairBySlug(slug);
  if (!pair) return { title: "Comparison Not Found | ScrapeBench" };

  return {
    title: `${pair.a.name} vs ${pair.b.name} Pricing & Anti-Bot Benchmark (2026) | ScrapeBench`,
    description: `Compare ${pair.a.name} and ${pair.b.name} across real monthly bills (10k–250k pages), hidden JS/proxy multipliers, Cloudflare bypass rates, MCP support, and Python snippets.`,
  };
}

export default async function CompareDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const pair = getComparisonPairBySlug(slug);
  if (!pair) notFound();

  const { a, b } = pair;
  const benchA = BENCHMARKS[a.id];
  const benchB = BENCHMARKS[b.id];

  const scenarioRows = SCENARIOS.map((sc) => {
    const resA = calculateProviderCost(a, {
      ...sc,
      requireMcp: false,
      includeSelfHosted: true,
      usableRagMode: false,
      llmInputPricePer1M: 0,
    });
    const resB = calculateProviderCost(b, {
      ...sc,
      requireMcp: false,
      includeSelfHosted: true,
      usableRagMode: false,
      llmInputPricePer1M: 0,
    });
    const cheaper = resA.monthlyCost <= resB.monthlyCost ? a.name : b.name;
    const savings = Math.abs(resA.monthlyCost - resB.monthlyCost);
    return { sc, resA, resB, cheaper, savings };
  });

  const relatedPairs = getAllComparisonPairs()
    .filter((p) => p.slug !== slug && (p.a.id === a.id || p.b.id === a.id || p.a.id === b.id || p.b.id === b.id))
    .slice(0, 6);

  return (
    <article className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
        <Link href="/" className="text-emerald-400 hover:underline">
          Calculator
        </Link>
        <span>/</span>
        <Link href="/compare/" className="hover:text-slate-200">
          Comparisons
        </Link>
        <span>/</span>
        <span className="text-slate-300">
          {a.name} vs {b.name}
        </span>
      </div>

      <header className="mt-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          {a.name} vs {b.name}: 2026 Real Cost &amp; Anti-Bot Comparison
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          An objective breakdown of <strong>{a.name}</strong> ({a.tagline}) vs{" "}
          <strong>{b.name}</strong> ({b.tagline}) normalized across credit
          multipliers, JS rendering, Cloudflare/WAF difficulty, and LLM RAG
          Markdown pipelines.
        </p>
      </header>

      {/* Quick Side-by-Side Cards */}
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {[a, b].map((provider) => {
          const bench = BENCHMARKS[provider.id];
          return (
            <div
              key={provider.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0e1422] p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-white">
                    {provider.name}
                  </h2>
                  <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-[11px] font-mono text-slate-300">
                    {provider.promoBadge}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-400">
                  {provider.tagline}
                </p>

                <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-800/80 bg-slate-900/40 p-3 text-xs">
                  <div>
                    <dt className="text-slate-400">Free Tier</dt>
                    <dd className="mt-0.5 font-medium text-white">
                      {provider.freeTier}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Anti-Bot Grade</dt>
                    <dd className="mt-0.5 font-medium text-emerald-400">
                      {provider.features.antiBotGrade}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Cloudflare Success</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-white">
                      {bench.successRate.antibot}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">P50 Latency / MD</dt>
                    <dd className="mt-0.5 font-mono text-white">
                      {(bench.p50LatencyMs / 1000).toFixed(1)}s ·{" "}
                      {bench.markdownScore}/10
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900/70 px-2 py-1">
                    {provider.features.nativeMcp ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-slate-500" />
                    )}
                    MCP Server
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900/70 px-2 py-1">
                    {provider.features.nativeMarkdown ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-slate-500" />
                    )}
                    Native Markdown
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900/70 px-2 py-1">
                    {!provider.billsFailedRequests ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-amber-400" />
                    )}
                    0-Fail Billing
                  </span>
                </div>
              </div>

              <div className="mt-5">
                <a
                  href={provider.affiliateUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
                >
                  <span>
                    {provider.name}: {provider.ctaText}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* 4-Scenario Real Monthly Bill Table */}
      <section className="mt-10 rounded-2xl border border-slate-800 bg-[#0e1422] overflow-hidden">
        <div className="border-b border-slate-800 px-5 py-4">
          <h2 className="text-lg font-bold text-white">
            Normalized Monthly Bill Comparison (4 Workloads)
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Includes JS rendering, anti-bot proxy multipliers, and JSON schema
            add-ons where applicable.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-900/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-5 py-3">Workload Scenario</th>
                <th className="px-5 py-3">{a.name}</th>
                <th className="px-5 py-3">{b.name}</th>
                <th className="px-5 py-3">Cheaper Option</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {scenarioRows.map(({ sc, resA, resB, cheaper, savings }) => (
                <tr key={sc.label} className="hover:bg-slate-900/40">
                  <td className="px-5 py-4 font-medium text-white">
                    {sc.label}
                  </td>
                  <td className="px-5 py-4 font-mono">
                    <div className="font-bold text-white">
                      {formatCurrency(resA.monthlyCost)}/mo
                    </div>
                    <div className="text-[11px] text-slate-400">
                      ${resA.effectivePer1k.toFixed(2)}/1k ·{" "}
                      {resA.effectiveSuccessRate}% ok
                    </div>
                  </td>
                  <td className="px-5 py-4 font-mono">
                    <div className="font-bold text-white">
                      {formatCurrency(resB.monthlyCost)}/mo
                    </div>
                    <div className="text-[11px] text-slate-400">
                      ${resB.effectivePer1k.toFixed(2)}/1k ·{" "}
                      {resB.effectiveSuccessRate}% ok
                    </div>
                  </td>
                  <td className="px-5 py-4 text-xs">
                    <span className="rounded-md bg-emerald-500/15 px-2 py-1 font-semibold text-emerald-300">
                      {cheaper} (saves {formatCurrency(savings)}/mo)
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pros, Cons & Code Snippets */}
      <section className="mt-10 grid gap-6 md:grid-cols-2">
        {[a, b].map((provider) => (
          <div
            key={provider.id}
            className="rounded-2xl border border-slate-800 bg-[#0e1422] p-5 space-y-4"
          >
            <h3 className="text-base font-bold text-white">
              {provider.name} — Pros, Watch-Outs &amp; Python Code
            </h3>
            <p className="text-xs leading-relaxed text-slate-400">
              {provider.pricingNotes}
            </p>
            <div className="space-y-2 text-xs">
              <div className="font-semibold text-emerald-400">Why pick {provider.name}</div>
              <ul className="space-y-1 text-slate-300">
                {provider.pros.map((p) => (
                  <li key={p}>• {p}</li>
                ))}
              </ul>
              <div className="pt-2 font-semibold text-rose-400">Trade-offs</div>
              <ul className="space-y-1 text-slate-400">
                {provider.cons.map((c) => (
                  <li key={c}>• {c}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Python Quickstart
              </div>
              <pre className="mt-1.5 overflow-x-auto rounded-xl border border-slate-800 bg-[#05080f] p-3 font-mono text-[11px] leading-relaxed text-slate-200">
                <code>{provider.pythonSnippet}</code>
              </pre>
            </div>
          </div>
        ))}
      </section>

      {/* Quick Verdict */}
      <section className="mt-10 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6">
        <h2 className="text-lg font-bold text-white">
          Quick Engineering Verdict: {a.name} vs {b.name}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          Choose <strong>{a.name}</strong> if you prioritize{" "}
          {a.pros[0].toLowerCase()} (Cloudflare success:{" "}
          <span className="font-mono text-emerald-300">
            {benchA.successRate.antibot}%
          </span>
          ). Choose <strong>{b.name}</strong> if you prioritize{" "}
          {b.pros[0].toLowerCase()} (Cloudflare success:{" "}
          <span className="font-mono text-emerald-300">
            {benchB.successRate.antibot}%
          </span>
          ). Need custom page volumes?{" "}
          <Link href="/#calculator" className="text-emerald-400 underline">
            Dial in your exact numbers on the interactive calculator →
          </Link>
        </p>
      </section>

      {/* Related Internal Links for SEO */}
      <section className="mt-12">
        <h2 className="text-base font-bold text-white">
          Related API Comparisons
        </h2>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {relatedPairs.map((rel) => (
            <Link
              key={rel.slug}
              href={`/compare/${rel.slug}/`}
              className="rounded-xl border border-slate-800 bg-[#0e1422] px-4 py-3 text-xs font-medium text-slate-200 hover:border-emerald-500/40 hover:text-emerald-300"
            >
              {rel.a.name} vs {rel.b.name} →
            </Link>
          ))}
        </div>
      </section>
    </article>
  );
}

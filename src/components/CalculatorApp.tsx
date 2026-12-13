"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Cpu,
  Globe,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  BENCHMARK_META,
  calculateAll,
  Difficulty,
  formatCurrency,
  OutputFormat,
} from "@/lib/calculator";

const VOLUME_PRESETS = [
  { label: "5k", value: 5000 },
  { label: "25k", value: 25000 },
  { label: "100k", value: 100000 },
  { label: "250k", value: 250000 },
  { label: "1M", value: 1000000 },
];

const DIFFICULTY_OPTIONS: {
  id: Difficulty;
  label: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    id: "static",
    label: "Static HTML",
    desc: "Docs, blogs, wikis (no JS)",
    icon: <Globe className="h-4 w-4" />,
  },
  {
    id: "js",
    label: "Dynamic JS / SPA",
    desc: "React, Next.js, headless browser",
    icon: <Zap className="h-4 w-4" />,
  },
  {
    id: "antibot",
    label: "Cloudflare / WAF",
    desc: "Residential proxies + JS render",
    icon: <ShieldCheck className="h-4 w-4" />,
  },
  {
    id: "stealth",
    label: "Stealth / Akamai",
    desc: "Amazon, DataDome, hardest sites",
    icon: <ShieldAlert className="h-4 w-4" />,
  },
];

const OUTPUT_OPTIONS: { id: OutputFormat; label: string; hint: string }[] = [
  { id: "markdown", label: "LLM Markdown (RAG)", hint: "Clean text for agents" },
  { id: "json", label: "Structured JSON", hint: "Schema extraction (+credits)" },
  { id: "html", label: "Raw HTML", hint: "Parse yourself" },
];

// Logarithmic slider mapping for smooth control from 1,000 to 2,000,000
function sliderToPages(pos: number): number {
  const minLog = Math.log10(1000);
  const maxLog = Math.log10(2000000);
  const val = Math.pow(10, minLog + (pos / 100) * (maxLog - minLog));
  if (val < 10000) return Math.round(val / 500) * 500;
  if (val < 100000) return Math.round(val / 5000) * 5000;
  return Math.round(val / 10000) * 10000;
}

function pagesToSlider(pages: number): number {
  const clamped = Math.max(1000, Math.min(2000000, pages));
  const minLog = Math.log10(1000);
  const maxLog = Math.log10(2000000);
  return ((Math.log10(clamped) - minLog) / (maxLog - minLog)) * 100;
}

const LLM_TIERS = [
  { label: "Flash / Mini ($0.15/1M)", price: 0.15 },
  { label: "Frontier ($2.50/1M)", price: 2.5 },
  { label: "Reasoning ($5.00/1M)", price: 5.0 },
];

export default function CalculatorApp() {
  const [monthlyPages, setMonthlyPages] = useState<number>(50000);
  const [difficulty, setDifficulty] = useState<Difficulty>("antibot");
  const [outputFormat, setOutputFormat] = useState<OutputFormat>("markdown");
  const [requireMcp, setRequireMcp] = useState<boolean>(false);
  const [includeSelfHosted, setIncludeSelfHosted] = useState<boolean>(true);
  const [usableRagMode, setUsableRagMode] = useState<boolean>(true);
  const [llmInputPricePer1M, setLlmInputPricePer1M] = useState<number>(2.5);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const results = useMemo(
    () =>
      calculateAll({
        monthlyPages,
        difficulty,
        outputFormat,
        requireMcp,
        includeSelfHosted,
        usableRagMode,
        llmInputPricePer1M,
      }),
    [
      monthlyPages,
      difficulty,
      outputFormat,
      requireMcp,
      includeSelfHosted,
      usableRagMode,
      llmInputPricePer1M,
    ]
  );

  const maxCost = useMemo(() => {
    const valid = results
      .map((r) => r.monthlyCost)
      .filter((c) => Number.isFinite(c) && c > 0);
    return valid.length ? Math.max(...valid) : 100;
  }, [results]);

  const bestManaged = useMemo(
    () =>
      results.find(
        (r) => r.provider.category !== "self-hosted" && r.effectiveSuccessRate >= 80
      ) ?? results[0],
    [results]
  );

  const highestReliability = useMemo(() => {
    if (!results.length) return undefined;
    return [...results].sort(
      (a, b) => b.effectiveSuccessRate - a.effectiveSuccessRate
    )[0];
  }, [results]);

  const selfHostedResult = useMemo(
    () => results.find((r) => r.provider.category === "self-hosted"),
    [results]
  );

  const handleCopy = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <section id="calculator" className="mx-auto max-w-6xl px-4 sm:px-6">
      {/* Control Panel */}
      <div className="rounded-2xl border border-slate-800 bg-[#0e1422] p-5 shadow-2xl shadow-black/40 sm:p-7">
        <div className="grid gap-7 lg:grid-cols-12">
          {/* Volume */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                1. Monthly Pages Scraped
              </label>
              <span className="font-mono text-xl font-bold text-emerald-400">
                {monthlyPages.toLocaleString()}
                <span className="ml-1 text-xs font-normal text-slate-400">
                  /mo
                </span>
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={100}
              step={0.5}
              value={pagesToSlider(monthlyPages)}
              onChange={(e) =>
                setMonthlyPages(sliderToPages(Number(e.target.value)))
              }
              className="w-full"
              aria-label="Monthly pages scraped"
            />

            <div className="flex flex-wrap gap-2 pt-1">
              {VOLUME_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setMonthlyPages(preset.value)}
                  className={`rounded-md px-2.5 py-1 font-mono text-xs transition ${
                    monthlyPages === preset.value
                      ? "bg-emerald-500 text-slate-950 font-semibold"
                      : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Output & Filters */}
          <div className="lg:col-span-7 space-y-4">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                2. Target Output Format
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {OUTPUT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setOutputFormat(opt.id)}
                    className={`rounded-xl border px-3 py-2.5 text-left transition ${
                      outputFormat === opt.id
                        ? "border-emerald-500/70 bg-emerald-500/10 text-white"
                        : "border-slate-800 bg-slate-900/50 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className="text-[11px] text-slate-400">{opt.hint}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setUsableRagMode(!usableRagMode)}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  usableRagMode
                    ? "border-amber-400/80 bg-amber-500/15 text-amber-200"
                    : "border-slate-700 bg-slate-900/60 text-slate-300 hover:border-slate-600"
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
                Cost per Usable RAG Page (API + LLM Tokens ÷ Pass%)
              </button>

              <button
                type="button"
                onClick={() => setRequireMcp(!requireMcp)}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  requireMcp
                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                    : "border-slate-700 bg-slate-900/60 text-slate-300 hover:border-slate-600"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                MCP Server Required
              </button>

              <button
                type="button"
                onClick={() => setIncludeSelfHosted(!includeSelfHosted)}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  includeSelfHosted
                    ? "border-cyan-500/70 bg-cyan-500/10 text-cyan-300"
                    : "border-slate-700 bg-slate-900/60 text-slate-300 hover:border-slate-600"
                }`}
              >
                <Cpu className="h-3.5 w-3.5" />
                Crawl4AI Break-Even
              </button>
            </div>

            {usableRagMode && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs">
                <span className="text-amber-200/90 font-medium">
                  Downstream LLM Input Rate:
                </span>
                {LLM_TIERS.map((tier) => (
                  <button
                    key={tier.price}
                    type="button"
                    onClick={() => setLlmInputPricePer1M(tier.price)}
                    className={`rounded-md px-2 py-0.5 font-mono text-[11px] transition ${
                      llmInputPricePer1M === tier.price
                        ? "bg-amber-400 text-slate-950 font-semibold"
                        : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Difficulty Selector */}
        <div className="mt-6 border-t border-slate-800/80 pt-5">
          <label className="mb-2.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
            3. Target Anti-Bot &amp; Rendering Difficulty (Triggers Hidden Credit Multipliers)
          </label>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {DIFFICULTY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDifficulty(opt.id)}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                  difficulty === opt.id
                    ? "border-emerald-500/80 bg-emerald-500/10 text-white shadow-sm shadow-emerald-500/10"
                    : "border-slate-800 bg-slate-900/40 text-slate-300 hover:border-slate-700"
                }`}
              >
                <span
                  className={`mt-0.5 rounded-lg p-1.5 ${
                    difficulty === opt.id
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {opt.icon}
                </span>
                <div>
                  <div className="text-sm font-semibold">{opt.label}</div>
                  <div className="text-xs text-slate-400">{opt.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Top Insights Strip */}
      {bestManaged && highestReliability && (
        <div className="mt-5 grid gap-3.5 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              Best Value Managed API
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-base font-bold text-white">
                {bestManaged.provider.name}
              </span>
              <span className="font-mono text-lg font-bold text-emerald-400">
                {formatCurrency(bestManaged.monthlyCost)}
                <span className="text-xs font-normal text-slate-400">/mo</span>
              </span>
            </div>
            <div className="mt-1 text-xs text-slate-400">
              ${bestManaged.effectivePer1k.toFixed(2)}/1k pages ·{" "}
              {bestManaged.effectiveSuccessRate}% success on{" "}
              {difficulty.toUpperCase()}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0e1422] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-400">
              Highest Anti-Bot Reliability
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-base font-bold text-white">
                {highestReliability.provider.name}
              </span>
              <span className="font-mono text-lg font-bold text-sky-400">
                {highestReliability.effectiveSuccessRate}%
              </span>
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Est. {formatCurrency(highestReliability.monthlyCost)}/mo ·{" "}
              {highestReliability.provider.billsFailedRequests
                ? "Bills compute"
                : "Pay-per-success"}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0e1422] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
              Self-Hosted Break-Even Insight
            </div>
            {selfHostedResult ? (
              <>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-base font-bold text-white">
                    Crawl4AI + Proxies
                  </span>
                  <span className="font-mono text-lg font-bold text-cyan-400">
                    {formatCurrency(selfHostedResult.monthlyCost)}
                    <span className="text-xs font-normal text-slate-400">
                      /mo
                    </span>
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-400">
                  {selfHostedResult.monthlyCost < bestManaged.monthlyCost
                    ? `Saves ~${formatCurrency(
                        bestManaged.monthlyCost - selfHostedResult.monthlyCost
                      )}/mo vs APIs (excludes DevOps time)`
                    : `Managed APIs are cheaper & simpler at ${monthlyPages.toLocaleString()} pages/mo`}
                </div>
              </>
            ) : (
              <div className="mt-1 text-xs text-slate-400">
                Toggle &ldquo;Show Crawl4AI Self-Hosted Break-Even&rdquo; above
                to compare DIY VPS + proxy costs.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Results Table */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-800 bg-[#0e1422]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-5 py-3.5">
          <div className="text-sm font-semibold text-white">
            Normalized Monthly Cost Comparison ({results.length} Providers)
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="inline-block h-2 w-2 rounded-full bg-amber-400" />
            <span>
              Benchmark telemetry:{" "}
              {BENCHMARK_META.status === "baseline_reference"
                ? `Reference baseline (${BENCHMARK_META.lastUpdated})`
                : `Live automated run (${BENCHMARK_META.lastUpdated})`}
            </span>
          </div>
        </div>

        <div className="divide-y divide-slate-800/80">
          {results.map((item, idx) => {
            const isExpanded = expandedId === item.provider.id;
            const barWidth = Math.max(
              4,
              Math.min(100, (item.monthlyCost / maxCost) * 100)
            );
            const successColor =
              item.effectiveSuccessRate >= 95
                ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/30"
                : item.effectiveSuccessRate >= 85
                ? "text-sky-400 bg-sky-500/10 border-sky-500/30"
                : "text-amber-400 bg-amber-500/10 border-amber-500/30";

            return (
              <div key={item.provider.id} className="transition hover:bg-slate-900/40">
                <div className="grid grid-cols-1 items-center gap-4 px-5 py-4 lg:grid-cols-12">
                  {/* Provider Identity */}
                  <div className="lg:col-span-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 font-mono text-xs text-slate-300">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-white">
                            {item.provider.name}
                          </span>
                          {idx === 0 && (
                            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                              Cheapest Reliable
                            </span>
                          )}
                          {item.provider.category === "self-hosted" && (
                            <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-cyan-300">
                              Open Source
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] text-slate-400">
                          {item.provider.features.nativeMcp && (
                            <span className="rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.2 text-slate-300">
                              MCP
                            </span>
                          )}
                          {item.provider.features.nativeMarkdown && (
                            <span className="rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.2 text-slate-300">
                              Markdown
                            </span>
                          )}
                          {!item.provider.billsFailedRequests && (
                            <span className="rounded border border-emerald-500/20 bg-emerald-500/5 px-1.5 py-0.2 text-emerald-300">
                              0-Fail Billing
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Cost & Visual Bar */}
                  <div className="lg:col-span-3">
                    {item.unusableOnTarget ? (
                      <div>
                        <span className="inline-block rounded-md border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 font-mono text-xs font-bold text-rose-300">
                          Unusable (0% live pass)
                        </span>
                        <div className="mt-1 text-[11px] text-slate-400">
                          Raw API: {formatCurrency(item.apiMonthlyCost)}/mo · blocked on {difficulty.toUpperCase()}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-xl font-bold text-white">
                            {formatCurrency(item.monthlyCost)}
                          </span>
                          <span className="font-mono text-xs text-slate-400">
                            (${item.effectivePer1k.toFixed(2)}/1k{usableRagMode ? " usable" : ""})
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full ${
                              idx === 0 ? "bg-emerald-400" : "bg-sky-500/80"
                            }`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        <div className="mt-1 text-[11px] text-slate-400">
                          {usableRagMode ? (
                            <>
                              API {formatCurrency(item.apiMonthlyCost)} + LLM{" "}
                              {formatCurrency(item.llmTokenMonthlyCost)} (
                              {(item.avgTokensPerPage / 1000).toFixed(1)}k tok)
                            </>
                          ) : (
                            <>
                              Plan:{" "}
                              <span className="text-slate-300">
                                {item.recommendedTier}
                              </span>{" "}
                              ·{" "}
                              <span className="font-mono text-slate-300">
                                {item.effectiveMultiplier}x
                              </span>{" "}
                              multiplier
                            </>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Reliability & Latency */}
                  <div className="flex items-center gap-3 lg:col-span-2">
                    <span
                      className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold ${successColor}`}
                    >
                      {item.effectiveSuccessRate}%
                    </span>
                    <div className="text-xs text-slate-400">
                      <div className="font-mono text-slate-200">
                        {(item.benchmark.p50LatencyMs / 1000).toFixed(1)}s P50
                      </div>
                      <div>MD {item.benchmark.markdownScore}/10</div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-end gap-2 lg:col-span-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : item.provider.id)
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                    >
                      <Code2 className="h-3.5 w-3.5" />
                      <span>Math &amp; Code</span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>

                    <a
                      href={item.provider.affiliateUrl}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
                    >
                      <span>{item.provider.ctaText}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>

                {/* Suitability Warning */}
                {item.suitabilityWarning && (
                  <div className="mx-5 mb-3 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span>{item.suitabilityWarning}</span>
                  </div>
                )}

                {/* Expanded Math + Code Drawer */}
                {isExpanded && (
                  <div className="border-t border-slate-800/80 bg-[#080c14] px-5 py-4">
                    <div className="grid gap-5 lg:grid-cols-12">
                      <div className="lg:col-span-6 space-y-3 text-xs">
                        <div>
                          <div className="font-semibold uppercase tracking-wider text-slate-400">
                            Cost Breakdown Formula
                          </div>
                          <div className="mt-1 rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 font-mono text-emerald-300">
                            {item.breakdown}
                          </div>
                        </div>
                        <p className="leading-relaxed text-slate-300">
                          {item.provider.pricingNotes}
                        </p>
                        <div className="grid grid-cols-2 gap-3 pt-1">
                          <div>
                            <div className="font-semibold text-emerald-400">
                              Strengths
                            </div>
                            <ul className="mt-1 space-y-1 text-slate-300">
                              {item.provider.pros.map((p) => (
                                <li key={p}>• {p}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <div className="font-semibold text-rose-400">
                              Watch-Outs
                            </div>
                            <ul className="mt-1 space-y-1 text-slate-400">
                              {item.provider.cons.map((c) => (
                                <li key={c}>• {c}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        <div className="pt-1">
                          <Link
                            href="/compare/"
                            className="text-emerald-400 hover:underline"
                          >
                            Compare {item.provider.name} head-to-head →
                          </Link>
                        </div>
                      </div>

                      <div className="lg:col-span-6">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Quickstart Python Snippet
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(
                                item.provider.id,
                                item.provider.pythonSnippet
                              )
                            }
                            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
                          >
                            {copiedId === item.provider.id ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-400" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="mt-2 overflow-x-auto rounded-xl border border-slate-800 bg-[#05080f] p-3.5 font-mono text-xs leading-relaxed text-slate-200">
                          <code>{item.provider.pythonSnippet}</code>
                        </pre>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

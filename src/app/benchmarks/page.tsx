import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ArrowUpRight, CheckCircle2, Terminal, XCircle } from "lucide-react";
import {
  BENCHMARK_META,
  BENCHMARKS,
  LIVE_RUNS,
  PROVIDERS,
} from "@/lib/calculator";

export const metadata: Metadata = {
  title: "Live Web Scraping & Anti-Bot API Benchmarks (2026) | ScrapeBench",
  description:
    "Open-methodology reliability, P50/P95 latency, WAF soft-block detection, and LLM Markdown cleanliness benchmarks across 12 web scraping APIs.",
};

export default function BenchmarksPage() {
  const rows = PROVIDERS.map((provider) => ({
    provider,
    bench: BENCHMARKS[provider.id],
  })).sort(
    (a, b) => b.bench.successRate.antibot - a.bench.successRate.antibot
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="max-w-3xl">
        <Link
          href="/"
          className="text-xs font-medium text-emerald-400 hover:underline"
        >
          ← Back to Cost Calculator
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            <Activity className="h-3.5 w-3.5" />
            {BENCHMARK_META.status === "live_automated"
              ? `Live Automated Run · ${BENCHMARK_META.lastUpdated}`
              : `Reference Baseline · ${BENCHMARK_META.lastUpdated}`}
          </span>
          <a
            href="https://github.com/LightLNT/scrapebench/blob/main/scripts/run_benchmark.py"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs text-slate-300 hover:text-white"
          >
            <Terminal className="h-3.5 w-3.5" />
            Inspect Open Benchmark Harness
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Scraping API Reliability, Latency &amp; Markdown Quality Matrix
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          Most vendor comparisons quietly count Cloudflare &ldquo;Just a
          moment...&rdquo; challenge pages as HTTP 200 successes. Our harness
          checks both WAF block signatures and expected DOM content, plus scores
          output Markdown cleanliness for LLM RAG pipelines.
        </p>
      </div>

      {/* Main Matrix Table */}
      <section className="mt-8 overflow-hidden rounded-2xl border border-slate-800 bg-[#0e1422]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-900/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Provider</th>
                <th className="px-4 py-3.5">Static HTML</th>
                <th className="px-4 py-3.5">JS / SPA</th>
                <th className="px-4 py-3.5">Cloudflare WAF</th>
                <th className="px-4 py-3.5">Hard Stealth</th>
                <th className="px-4 py-3.5">P50 / P95 Latency</th>
                <th className="px-4 py-3.5">MD Score</th>
                <th className="px-4 py-3.5">Data Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 font-mono text-xs">
              {rows.map(({ provider, bench }) => (
                <tr key={provider.id} className="hover:bg-slate-900/40">
                  <td className="px-5 py-3.5 font-sans">
                    <div className="font-semibold text-white">
                      {provider.name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {provider.features.antiBotGrade} Anti-Bot
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-emerald-400">
                    {bench.successRate.static}%
                  </td>
                  <td className="px-4 py-3.5 text-slate-200">
                    {bench.successRate.js}%
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-sky-300">
                    {bench.successRate.antibot}%
                  </td>
                  <td className="px-4 py-3.5 text-slate-200">
                    {bench.successRate.stealth}%
                  </td>
                  <td className="px-4 py-3.5 text-slate-300">
                    {(bench.p50LatencyMs / 1000).toFixed(2)}s /{" "}
                    {(bench.p95LatencyMs / 1000).toFixed(2)}s
                  </td>
                  <td className="px-4 py-3.5 text-emerald-300">
                    {bench.markdownScore}/10
                  </td>
                  <td className="px-4 py-3.5 font-sans">
                    {bench.source === "live" ? (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                        Live Test
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400">
                        Baseline
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Raw Per-URL Telemetry Logs */}
      {LIVE_RUNS.length > 0 && (
        <section className="mt-10 overflow-hidden rounded-2xl border border-slate-800 bg-[#0e1422]">
          <div className="border-b border-slate-800 px-5 py-4">
            <h2 className="text-base font-bold text-white">
              Latest Raw Per-URL Execution Logs ({LIVE_RUNS.length} probes)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Unedited responses from the most recent automated harness run,
              including soft-block checks and output token bloat.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="border-b border-slate-800 bg-slate-900/60 text-slate-400">
                <tr>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Tier</th>
                  <th className="px-4 py-3">Outcome</th>
                  <th className="px-4 py-3">Latency</th>
                  <th className="px-4 py-3">~Tokens</th>
                  <th className="px-4 py-3">MD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {LIVE_RUNS.map((run, i) => (
                  <tr key={`${run.provider}-${run.targetId}-${i}`}>
                    <td className="px-4 py-2.5 text-white">{run.provider}</td>
                    <td className="px-4 py-2.5 text-slate-300">
                      {run.targetId}
                    </td>
                    <td className="px-4 py-2.5 text-slate-400">
                      {run.difficulty}
                    </td>
                    <td className="px-4 py-2.5">
                      {run.passed ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" /> PASS (
                          {run.statusCode})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-400">
                          <XCircle className="h-3.5 w-3.5" /> {run.reason}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-300">
                      {run.latencyMs}ms
                    </td>
                    <td className="px-4 py-2.5 text-slate-300">
                      {run.approxTokens.toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-emerald-300">
                      {run.markdownScore}/10
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

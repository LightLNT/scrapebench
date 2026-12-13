import type { Metadata } from "next";
import Link from "next/link";
import { Terminal } from "lucide-react";
import "./globals.css";

export const metadata: Metadata = {
  title: "ScrapeBench — AI Web Scraping & Proxy API Cost Calculator (2026)",
  description:
    "Compare real monthly costs, hidden JS/anti-bot multipliers, MCP support, and benchmark reliability across Firecrawl, Bright Data, Apify, ZenRows, ScrapingBee, Oxylabs, and self-hosted Crawl4AI.",
  openGraph: {
    title: "ScrapeBench — AI Web Scraping & Proxy API Cost Calculator",
    description:
      "Stop getting burned by 25x–75x hidden scraping credit multipliers. Calculate real monthly costs across 12 AI & anti-bot scraping APIs.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#090d16]/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
            <Link
              href="/"
              className="flex items-center gap-2.5 font-semibold tracking-tight text-white"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                <Terminal className="h-4 w-4" />
              </span>
              <span className="text-lg">
                Scrape<span className="text-emerald-400">Bench</span>
              </span>
              <span className="hidden rounded-full border border-slate-700 bg-slate-800/70 px-2 py-0.5 text-[11px] font-mono text-slate-300 sm:inline-block">
                2026 Live Matrix
              </span>
            </Link>

            <nav className="flex items-center gap-5 text-sm text-slate-300">
              <Link href="/#calculator" className="hover:text-white transition">
                Calculator
              </Link>
              <Link href="/compare/" className="hover:text-white transition">
                66 Comparisons
              </Link>
              <Link href="/#methodology" className="hover:text-white transition">
                Methodology
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="mt-20 border-t border-slate-800/80 bg-[#060910]">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
              <div className="max-w-lg space-y-2">
                <div className="flex items-center gap-2 font-semibold text-white">
                  <Terminal className="h-4 w-4 text-emerald-400" />
                  <span>ScrapeBench</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-400">
                  Independent cost normalization &amp; anti-bot benchmarking for AI
                  Agent, RAG, and web data pipelines. Pricing models are verified
                  against public documentation and normalized to real effective
                  monthly bills.
                </p>
              </div>
              <div className="max-w-md rounded-lg border border-slate-800 bg-slate-900/50 p-3.5 text-xs leading-relaxed text-slate-400">
                <strong className="text-slate-200">
                  Transparency &amp; Affiliate Disclosure:
                </strong>{" "}
                Some provider links are affiliate links that help fund our
                automated weekly benchmark infrastructure at zero extra cost to
                you. Rankings and math are 100% deterministic and never altered
                by partner commissions.
              </div>
            </div>
            <div className="mt-8 border-t border-slate-800/60 pt-5 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
              <span>© {new Date().getFullYear()} ScrapeBench. Built for developers.</span>
              <div className="flex gap-4">
                <Link href="/compare/" className="hover:text-slate-300">
                  All Provider Comparisons
                </Link>
                <Link href="/sitemap.xml" className="hover:text-slate-300">
                  Sitemap
                </Link>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}

# ScrapeBench

Independent AI Web Scraping & Proxy API Cost Calculator + Live Anti-Bot Benchmark.

## Features
- **Interactive Normalized Cost Calculator**: Exposes 5x–75x hidden multipliers across JS rendering, anti-bot proxies, and structured JSON extraction for 12 providers (Firecrawl, Bright Data, Apify, ZenRows, ScrapingBee, Oxylabs, ScraperAPI, Jina Reader, Tavily, SOAX, Zyte, and self-hosted Crawl4AI).
- **66 Programmatic Head-to-Head Comparison Pages**: Pre-rendered static routes (`/compare/[a]-vs-[b]/`) with 4 workload scenarios and copyable Python snippets.
- **Automated Weekly Benchmark Harness**: `scripts/run_benchmark.py` + `.github/workflows/weekly-benchmark.yml` for reproducible latency, success rate, and Markdown quality updates.
- **Zero-Cost Static Export**: Configured with `output: "export"` for direct Cloudflare Pages deployment (`out/`).

## Local Development

```bash
npm install
npm run dev
```

## Production Static Build

```bash
npm run build
```

Deploy the generated `out/` directory to Cloudflare Pages.

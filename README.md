# ScrapeBench — AI Web Scraping & Proxy API Cost Calculator + Live Benchmark

**Live Tool:** https://scrapebench.sophiacampbelllate.workers.dev/  
**Live Benchmarks & Raw Logs:** https://scrapebench.sophiacampbelllate.workers.dev/benchmarks/

Most web scraping API comparisons are written by vendors and hide two real production costs:
1. **5x–75x Hidden Credit Multipliers** (JavaScript rendering, residential proxies, stealth browsers, and JSON schema extraction).
2. **3x–4x Downstream LLM Token Bloat & Fake HTTP 200 WAF Stubs** that silently pollute RAG vector databases.

ScrapeBench normalizes **12 providers** into one comparable **Effective Cost per Usable RAG Page**:

```text
Effective Monthly Cost = (Scraping API Cost + Downstream LLM Input Token Cost) ÷ Real Pass Rate
```

---

## Live Benchmark Snapshot (24 Probes · 2026-12-13)

Measured with [`scripts/run_benchmark.py`](./scripts/run_benchmark.py) (zero external dependencies, checks DOM keywords + WAF soft-block stubs + `<400 char` truncated block pages instead of blindly trusting HTTP 200):

| Target | Difficulty | Firecrawl v2 | Tavily Extract | ScrapingBee | Jina Reader (Keyless) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `docs.python.org` | Static HTML | PASS (5.9s · ~1,337 tok) | PASS (6.3s · ~882 tok) | PASS (8.5s · ~1,682 tok) | PASS (5.8s · ~883 tok) |
| `books.toscrape.com` | Static Catalog | PASS (6.0s · ~2,263 tok) | PASS (5.5s · ~846 tok) | PASS (7.3s · ~2,608 tok) | PASS (6.9s · ~2,115 tok) |
| `quotes.toscrape.com/js/` | Client-Side JS | PASS (6.0s · ~376 tok) | PASS (5.8s · ~357 tok) | PASS (7.7s · ~379 tok) | **FAIL** (missed JS DOM) |
| `news.ycombinator.com` | Dynamic Feed | PASS (6.1s · ~3,397 tok) | PASS (5.4s · ~936 tok) | PASS (9.0s · ~2,400 tok) | PASS (5.7s · ~3,698 tok) |
| `scrapethissite.com` | Anti-Bot Tier | PASS (6.1s · ~5,668 tok) | PASS (5.8s · ~5,907 tok) | PASS (9.8s · ~5,873 tok) | PASS (6.4s · ~5,634 tok) |
| `g2.com` category page | Hard WAF | **FAIL** (WAF stub) | **FAIL** (WAF stub) | **FAIL** (timeout) | **FAIL** (WAF stub) |

### Key Findings
- **Up to 4x RAG Token Bloat:** On `news.ycombinator.com`, Tavily returned **~936 tokens**, ScrapingBee **~2,400 tokens** (2.6x), Firecrawl v2 **~3,397 tokens** (3.6x), and Jina Reader **~3,698 tokens** (4.0x).
- **Hard WAF Reality Check:** All 4 standard tiers failed on G2 — Firecrawl, Tavily, and Jina returned ~48-token WAF stubs that naive benchmarks falsely report as HTTP 200.
- **Self-Hosted Break-Even:** Includes a real-time **Crawl4AI + Residential Proxy** cost line to show when self-hosting beats managed SaaS APIs.

---

## Covered Providers (12) + 66 Head-to-Head Pages

Firecrawl · Bright Data Web Unlocker · Apify · ZenRows · ScrapingBee · Oxylabs · ScraperAPI · Jina Reader · Tavily Extract · SOAX · Zyte API · Crawl4AI (Self-Hosted)

---

## Reproduce the Benchmark Locally (Zero Dependencies)

```bash
cp .env.example .env
# Add any free-tier API keys to .env (Jina works keyless via BENCH_INCLUDE_KEYLESS_JINA=1)

# Run 1 probe per cell (or --runs 3 for multi-run variance & latency std-dev)
python scripts/run_benchmark.py --runs 3
```

## Run the Web App Locally

```bash
npm install
npm run dev
```

Static production build (deployed on Cloudflare Workers Static Assets via `wrangler.jsonc`):

```bash
npm run build
```

PRs for new providers, pricing edge cases, or harder public benchmark targets are welcome!

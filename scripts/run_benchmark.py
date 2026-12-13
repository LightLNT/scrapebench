"""
ScrapeBench Automated Benchmark Runner (Python 3.8+ compatible, zero external deps)

Features:
- Loads API keys from local .env file or OS environment variables (GitHub Secrets)
- Tests standardized targets across 4 real difficulty tiers
- Detects soft blocks (Cloudflare challenge, CAPTCHA walls, Access Denied) even on HTTP 200
- Measures P50/P95 latency, Markdown cleanliness (0-10), and RAG output token efficiency
- Writes live results + per-URL run logs to src/data/benchmarks.json

Usage:
  1. Copy .env.example -> .env and fill in free API keys (Jina works even without a key)
  2. Run: python scripts/run_benchmark.py
"""

import argparse
import json
import os
import statistics
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

ROOT = Path(__file__).resolve().parent.parent
BENCHMARK_FILE = ROOT / "src" / "data" / "benchmarks.json"
ENV_FILE = ROOT / ".env"

# Standardized public benchmark targets (low-volume, polite, reproducible)
TARGETS = [
    {
        "id": "static-python-docs",
        "label": "Python Docs (Static HTML)",
        "difficulty": "static",
        "url": "https://docs.python.org/3/library/asyncio.html",
        "expected_keyword": "asyncio",
    },
    {
        "id": "static-books",
        "label": "Books to Scrape (Static Catalog)",
        "difficulty": "static",
        "url": "https://books.toscrape.com/",
        "expected_keyword": "Light in the Attic",
    },
    {
        "id": "js-quotes-spa",
        "label": "Quotes JS (Client-Side Rendered)",
        "difficulty": "js",
        "url": "https://quotes.toscrape.com/js/",
        "expected_keyword": "Einstein",
    },
    {
        "id": "js-hn-front",
        "label": "Hacker News (Dynamic Feed)",
        "difficulty": "js",
        "url": "https://news.ycombinator.com/",
        "expected_keyword": "points",
    },
    {
        "id": "antibot-botcheck",
        "label": "Cloudflare / Anti-Bot Testbed",
        "difficulty": "antibot",
        "url": "https://www.scrapethissite.com/pages/simple/",
        "expected_keyword": "Andorra",
    },
    {
        "id": "stealth-g2-style",
        "label": "WAF-Protected Public Page",
        "difficulty": "stealth",
        "url": "https://www.g2.com/categories/web-scraping",
        "expected_keyword": "Scraping",
    },
]

BLOCK_SIGNATURES = [
    "just a moment...",
    "checking your browser before accessing",
    "attention required! | cloudflare",
    "verify you are human",
    "enable javascript and cookies to continue",
    "access denied",
    "cf-browser-verification",
    "datadome",
    "perimeterx",
    "captcha-delivery",
]

TIMEOUT_SECONDS = 20


def load_dotenv() -> None:
    if not ENV_FILE.exists():
        return
    with ENV_FILE.open("r", encoding="utf-8") as f:
        for raw_line in f:
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if k and v and k not in os.environ:
                os.environ[k] = v


def detect_soft_block(body: str, expected_keyword: str) -> Tuple[bool, str]:
    """Detect WAF/CAPTCHA soft blocks, stub pages, or missing JS-rendered content."""
    if not body or len(body.strip()) < 400:
        return True, "empty_or_waf_stub"
    lower = body.lower()
    for sig in BLOCK_SIGNATURES:
        if sig in lower[:4000]:
            return True, f"waf_signature:{sig}"
    if expected_keyword and expected_keyword.lower() not in lower:
        return True, "missing_expected_content"
    return False, "ok"


def _http_request(
    url: str,
    method: str = "GET",
    headers: Optional[Dict[str, str]] = None,
    json_body: Optional[Dict[str, Any]] = None,
) -> Tuple[bool, int, int, str]:
    start = time.perf_counter()
    req_headers = {"User-Agent": "ScrapeBench/1.0 (+https://github.com/LightLNT/scrapebench)"}
    if headers:
        req_headers.update(headers)
    data = None
    if json_body is not None:
        data = json.dumps(json_body).encode("utf-8")
        req_headers.setdefault("Content-Type", "application/json")

    req = urllib.request.Request(url, data=data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT_SECONDS) as resp:
            body = resp.read().decode("utf-8", errors="ignore")
            elapsed_ms = int((time.perf_counter() - start) * 1000)
            return True, resp.status, elapsed_ms, body
    except urllib.error.HTTPError as e:
        elapsed_ms = int((time.perf_counter() - start) * 1000)
        body = ""
        try:
            body = e.read().decode("utf-8", errors="ignore")
        except Exception:
            pass
        return False, e.code, elapsed_ms, body
    except (urllib.error.URLError, TimeoutError, OSError):
        elapsed_ms = int((time.perf_counter() - start) * 1000)
        return False, 0, elapsed_ms, ""


def score_markdown_quality(text: str) -> float:
    """Heuristic 0-10 cleanliness score for LLM RAG ingestion."""
    if not text or len(text) < 80:
        return 3.0
    score = 8.2
    lower = text.lower()
    if "<script" in lower or "<style" in lower:
        score -= 2.2
    if lower.count("<div") > 12:
        score -= 1.4
    if "#" in text or "\n\n" in text:
        score += 1.1
    if "accept cookies" not in lower[:500] and "cookie policy" not in lower[:500]:
        score += 0.4
    return round(max(1.0, min(10.0, score)), 1)


def estimate_tokens(text: str) -> int:
    """Rough ~4 chars/token approximation for LLM input budgeting."""
    return max(0, int(len(text) / 4))


def extract_provider_text(provider_id: str, raw_body: str) -> str:
    if provider_id == "firecrawl":
        try:
            obj = json.loads(raw_body)
            return obj.get("data", {}).get("markdown", raw_body)
        except Exception:
            return raw_body
    if provider_id == "tavily":
        try:
            obj = json.loads(raw_body)
            results = obj.get("results", [])
            if results:
                return results[0].get("raw_content", "")
        except Exception:
            return raw_body
    return raw_body


def call_provider(
    provider_id: str, target_url: str, difficulty: str
) -> Optional[Tuple[bool, int, int, str]]:
    if provider_id == "firecrawl":
        key = os.getenv("FIRECRAWL_API_KEY")
        if not key:
            return None
        return _http_request(
            "https://api.firecrawl.dev/v2/scrape",
            method="POST",
            headers={"Authorization": f"Bearer {key}"},
            json_body={"url": target_url, "formats": ["markdown"]},
        )

    if provider_id == "jina-reader":
        key = os.getenv("JINA_API_KEY")
        # Only run Jina if explicitly enabled or key provided (avoids unintended rate limits in CI)
        if not key and os.getenv("BENCH_INCLUDE_KEYLESS_JINA", "0") != "1":
            return None
        headers = {"Authorization": f"Bearer {key}"} if key else {}
        return _http_request(f"https://r.jina.ai/{target_url}", headers=headers)

    if provider_id == "zenrows":
        key = os.getenv("ZENROWS_API_KEY")
        if not key:
            return None
        params = {
            "apikey": key,
            "url": target_url,
            "response_type": "markdown",
        }
        if difficulty in ("js", "antibot", "stealth"):
            params["js_render"] = "true"
        if difficulty in ("antibot", "stealth"):
            params["premium_proxy"] = "true"
        qs = urllib.parse.urlencode(params)
        return _http_request(f"https://api.zenrows.com/v1/?{qs}")

    if provider_id == "scrapingbee":
        key = os.getenv("SCRAPINGBEE_API_KEY")
        if not key:
            return None
        params = {
            "api_key": key,
            "url": target_url,
            "return_page_markdown": "true",
            "render_js": "true" if difficulty != "static" else "false",
        }
        if difficulty in ("antibot", "stealth"):
            params["premium_proxy"] = "true"
        qs = urllib.parse.urlencode(params)
        return _http_request(f"https://app.scrapingbee.com/api/v1/?{qs}")

    if provider_id == "scraperapi":
        key = os.getenv("SCRAPERAPI_KEY")
        if not key:
            return None
        params = {
            "api_key": key,
            "url": target_url,
            "output_format": "markdown",
        }
        if difficulty != "static":
            params["render"] = "true"
        qs = urllib.parse.urlencode(params)
        return _http_request(f"https://api.scraperapi.com/?{qs}")

    if provider_id == "tavily":
        key = os.getenv("TAVILY_API_KEY")
        if not key:
            return None
        return _http_request(
            "https://api.tavily.com/extract",
            method="POST",
            json_body={"api_key": key, "urls": [target_url]},
        )

    if provider_id == "bright-data":
        key = os.getenv("BRIGHTDATA_API_KEY")
        zone = os.getenv("BRIGHTDATA_ZONE", "web_unlocker1")
        if not key:
            return None
        return _http_request(
            "https://api.brightdata.com/request",
            method="POST",
            headers={"Authorization": f"Bearer {key}"},
            json_body={
                "zone": zone,
                "url": target_url,
                "format": "raw",
                "data_format": "markdown",
            },
        )

    return None


def _run_single_provider(provider_id: str, runs_per_cell: int = 1) -> Tuple[str, List[Dict[str, Any]]]:
    runs: List[Dict[str, Any]] = []
    for target in TARGETS:
        cell_passes = 0
        cell_latencies: List[int] = []
        last_entry: Optional[Dict[str, Any]] = None
        for _ in range(max(1, runs_per_cell)):
            res = call_provider(provider_id, target["url"], target["difficulty"])
            if res is None:
                return provider_id, []
            http_ok, status_code, elapsed_ms, raw_body = res
            extracted = extract_provider_text(provider_id, raw_body) if http_ok else ""
            blocked, reason = (
                detect_soft_block(extracted, target["expected_keyword"])
                if http_ok
                else (True, f"http_{status_code}")
            )
            passed = http_ok and not blocked
            tokens = estimate_tokens(extracted) if passed else 0
            md_score = score_markdown_quality(extracted) if passed else 0.0
            if passed:
                cell_passes += 1
            cell_latencies.append(elapsed_ms)
            last_entry = {
                "provider": provider_id,
                "targetId": target["id"],
                "difficulty": target["difficulty"],
                "passed": passed,
                "passRatio": f"{cell_passes}/{runs_per_cell}",
                "statusCode": status_code,
                "reason": reason,
                "latencyMs": int(statistics.median(cell_latencies)),
                "latencyStdMs": int(statistics.stdev(cell_latencies)) if len(cell_latencies) > 1 else 0,
                "approxTokens": tokens,
                "markdownScore": md_score,
            }
        if last_entry is not None:
            last_entry["passed"] = cell_passes > (runs_per_cell / 2.0)
            last_entry["passRatio"] = f"{cell_passes}/{runs_per_cell}"
            runs.append(last_entry)
            print(
                f"  [{provider_id}] {target['id']}: "
                f"{'PASS' if last_entry['passed'] else 'FAIL'} ({last_entry['passRatio']} · {last_entry['reason']}) "
                f"· {last_entry['latencyMs']}ms (±{last_entry['latencyStdMs']}ms) · ~{last_entry['approxTokens']} tok",
                flush=True,
            )
    return provider_id, runs


def run() -> None:
    parser = argparse.ArgumentParser(description="ScrapeBench Live Benchmark Runner")
    parser.add_argument(
        "--runs",
        type=int,
        default=int(os.getenv("BENCH_RUNS", "1")),
        help="Number of repeated probes per (provider, target) cell for variance tracking",
    )
    args = parser.parse_args()
    runs_per_cell = max(1, args.runs)

    load_dotenv()

    with BENCHMARK_FILE.open("r", encoding="utf-8") as f:
        data = json.load(f)

    updated_providers: List[str] = []
    live_runs: List[Dict[str, Any]] = []
    only_raw = os.getenv("BENCH_ONLY", "").strip()
    only_set = {x.strip() for x in only_raw.split(",") if x.strip()} if only_raw else None
    provider_ids = [
        pid for pid in data["results"].keys() if only_set is None or pid in only_set
    ]

    with ThreadPoolExecutor(max_workers=6) as pool:
        futures = {
            pool.submit(_run_single_provider, pid, runs_per_cell): pid
            for pid in provider_ids
        }
        for fut in as_completed(futures):
            provider_id, runs = fut.result()
            if not runs:
                continue
            metrics = data["results"][provider_id]
            updated_providers.append(provider_id)
            live_runs.extend(runs)

            latencies = [r["latencyMs"] for r in runs]
            md_scores = [r["markdownScore"] for r in runs if r["passed"]]
            token_counts = [r["approxTokens"] for r in runs if r["passed"]]
            bucket_outcomes: Dict[str, List[bool]] = {}
            for r in runs:
                bucket_outcomes.setdefault(r["difficulty"], []).append(r["passed"])

            for diff, outcomes in bucket_outcomes.items():
                rate = (sum(1 for x in outcomes if x) / len(outcomes)) * 100.0
                metrics["successRate"][diff] = round(rate, 1)

            latencies_sorted = sorted(latencies)
            metrics["p50LatencyMs"] = int(statistics.median(latencies_sorted))
            p95_idx = max(0, int(len(latencies_sorted) * 0.95) - 1)
            metrics["p95LatencyMs"] = int(latencies_sorted[p95_idx])
            if md_scores:
                metrics["markdownScore"] = round(statistics.mean(md_scores), 1)
            if token_counts:
                metrics["avgTokensPerPage"] = int(statistics.mean(token_counts))
            metrics["source"] = "live"

    if updated_providers:
        existing_live = set(data["meta"].get("liveProviders", []))
        merged_live = sorted(existing_live.union(updated_providers))
        existing_runs = [
            r for r in data.get("liveRuns", []) if r.get("provider") not in updated_providers
        ]
        merged_runs = sorted(
            existing_runs + live_runs, key=lambda r: (r["provider"], r["targetId"])
        )
        data["meta"]["status"] = "live_automated"
        data["meta"]["lastUpdated"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        data["meta"]["liveProviders"] = merged_live
        data["meta"]["note"] = (
            f"Live benchmark data collected for {len(merged_live)} provider(s): "
            + ", ".join(merged_live)
        )
        data["liveRuns"] = merged_runs
        with BENCHMARK_FILE.open("w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
            f.write("\n")
        print(
            f"\nSaved live benchmark telemetry for {updated_providers} -> src/data/benchmarks.json",
            flush=True,
        )
    else:
        print(
            "No provider API keys found in .env or environment.\n"
            "Tip: Copy .env.example to .env and add free API keys, or run:\n"
            "  $env:BENCH_INCLUDE_KEYLESS_JINA='1'; python scripts/run_benchmark.py",
            flush=True,
        )


if __name__ == "__main__":
    run()

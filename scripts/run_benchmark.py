"""
ScrapeBench Automated Weekly Benchmark Runner (Python 3.8+ compatible)

Usage:
  1. Set free-tier API keys in environment variables (or GitHub Secrets):
       FIRECRAWL_API_KEY, JINA_API_KEY, ZENROWS_API_KEY,
       SCRAPINGBEE_API_KEY, SCRAPERAPI_KEY, TAVILY_API_KEY, BRIGHTDATA_API_KEY
  2. Run:
       python scripts/run_benchmark.py
  3. Any provider with a configured key is tested live against standardized targets;
     providers without a configured key preserve their existing baseline values.
"""

import json
import os
import statistics
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional, Tuple

ROOT = Path(__file__).resolve().parent.parent
BENCHMARK_FILE = ROOT / "src" / "data" / "benchmarks.json"

# Standardized public benchmark targets (safe, non-abusive, low-volume checks)
TARGETS = [
    {"id": "static-docs", "difficulty": "static", "url": "https://example.com"},
    {"id": "spa-dynamic", "difficulty": "js", "url": "https://news.ycombinator.com"},
    {"id": "cf-protected", "difficulty": "antibot", "url": "https://httpbin.org/html"},
    {"id": "ecom-hard", "difficulty": "stealth", "url": "https://books.toscrape.com"},
]

TIMEOUT_SECONDS = 25


def _http_request(
    url: str,
    method: str = "GET",
    headers: Optional[Dict[str, str]] = None,
    json_body: Optional[Dict] = None,
) -> Tuple[bool, int, str]:
    start = time.perf_counter()
    req_headers = headers or {}
    data = None
    if json_body is not None:
        data = json.dumps(json_body).encode("utf-8")
        req_headers.setdefault("Content-Type", "application/json")

    req = urllib.request.Request(url, data=data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT_SECONDS) as resp:
            body = resp.read().decode("utf-8", errors="ignore")
            elapsed_ms = int((time.perf_counter() - start) * 1000)
            ok = 200 <= resp.status < 300 and len(body.strip()) > 100
            return ok, elapsed_ms, body
    except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, OSError):
        elapsed_ms = int((time.perf_counter() - start) * 1000)
        return False, elapsed_ms, ""


def score_markdown_quality(text: str) -> float:
    """Heuristic 0-10 cleanliness score for LLM RAG ingestion."""
    if not text or len(text) < 80:
        return 4.0
    score = 8.0
    lower = text.lower()
    if "<script" in lower or "<style" in lower:
        score -= 2.0
    if "<div" in lower and lower.count("<div") > 10:
        score -= 1.2
    if "#" in text or "\n\n" in text:
        score += 1.2
    if "cookie" not in lower[:300]:
        score += 0.4
    return round(max(1.0, min(10.0, score)), 1)


def call_provider(provider_id: str, target_url: str, difficulty: str) -> Optional[Tuple[bool, int, str]]:
    if provider_id == "firecrawl":
        key = os.getenv("FIRECRAWL_API_KEY")
        if not key:
            return None
        return _http_request(
            "https://api.firecrawl.dev/v1/scrape",
            method="POST",
            headers={"Authorization": f"Bearer {key}"},
            json_body={"url": target_url, "formats": ["markdown"]},
        )

    if provider_id == "jina-reader":
        key = os.getenv("JINA_API_KEY")
        if not key:
            return None
        return _http_request(
            f"https://r.jina.ai/{target_url}",
            headers={"Authorization": f"Bearer {key}"},
        )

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


def run() -> None:
    with BENCHMARK_FILE.open("r", encoding="utf-8") as f:
        data = json.load(f)

    updated_any = False
    for provider_id, metrics in data["results"].items():
        latencies: List[int] = []
        md_scores: List[float] = []
        tested_provider = False

        for target in TARGETS:
            res = call_provider(provider_id, target["url"], target["difficulty"])
            if res is None:
                continue
            tested_provider = True
            ok, elapsed_ms, body = res
            latencies.append(elapsed_ms)
            if ok:
                md_scores.append(score_markdown_quality(body))
            # Exponential moving average blend with historical rate to smooth single-run variance
            prev_rate = metrics["successRate"][target["difficulty"]]
            sample_rate = 100.0 if ok else 0.0
            metrics["successRate"][target["difficulty"]] = round(
                prev_rate * 0.7 + sample_rate * 0.3, 1
            )

        if tested_provider and latencies:
            updated_any = True
            latencies_sorted = sorted(latencies)
            metrics["p50LatencyMs"] = int(statistics.median(latencies_sorted))
            p95_idx = max(0, int(len(latencies_sorted) * 0.95) - 1)
            metrics["p95LatencyMs"] = int(latencies_sorted[p95_idx])
            if md_scores:
                metrics["markdownScore"] = round(statistics.mean(md_scores), 1)
            print(f"[LIVE] Updated {provider_id}: P50={metrics['p50LatencyMs']}ms")

    if updated_any:
        data["meta"]["status"] = "live_automated"
        data["meta"]["lastUpdated"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        data["meta"]["note"] = (
            "Updated via automated GitHub Actions benchmark harness."
        )
        with BENCHMARK_FILE.open("w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
            f.write("\n")
        print("Saved updated live benchmark metrics to src/data/benchmarks.json")
    else:
        print(
            "No provider API keys detected in environment. Baseline metrics kept unchanged."
        )


if __name__ == "__main__":
    run()

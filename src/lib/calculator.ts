import providersData from "@/data/providers.json";
import benchmarksData from "@/data/benchmarks.json";

export type Difficulty = "static" | "js" | "antibot" | "stealth";
export type OutputFormat = "html" | "markdown" | "json";
export type ProviderCategory =
  | "ai-native"
  | "scraping-api"
  | "enterprise-unlocker"
  | "self-hosted";

export interface PricingTier {
  name: string;
  monthlyPrice: number;
  includedUnits: number;
  ratePer1k?: number;
  ratePer1M?: number;
}

export interface Provider {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  category: ProviderCategory;
  website: string;
  affiliateUrl: string;
  ctaText: string;
  promoBadge: string;
  pricingModel: "tiered-credits" | "payg-per-1k" | "token-based" | "self-hosted";
  freeTier: string;
  billsFailedRequests: boolean;
  features: {
    nativeMarkdown: boolean;
    nativeJson: boolean;
    nativeMcp: boolean;
    antiBotGrade: "Low" | "Medium" | "High" | "Enterprise";
  };
  multipliers: {
    static: number;
    js: number;
    antibot: number;
    stealth: number;
    jsonAddon: number;
  };
  tiers: PricingTier[];
  overagePer1kUnits: number;
  pricingNotes: string;
  pros: string[];
  cons: string[];
  pythonSnippet: string;
}

export interface BenchmarkMetric {
  successRate: Record<Difficulty, number>;
  p50LatencyMs: number;
  p95LatencyMs: number;
  markdownScore: number;
  avgTokensPerPage?: number;
  source?: string;
}

export interface LiveRunLog {
  provider: string;
  targetId: string;
  difficulty: Difficulty;
  passed: boolean;
  statusCode: number;
  reason: string;
  latencyMs: number;
  approxTokens: number;
  markdownScore: number;
}

export interface CalculatorInput {
  monthlyPages: number;
  difficulty: Difficulty;
  outputFormat: OutputFormat;
  requireMcp: boolean;
  includeSelfHosted: boolean;
  usableRagMode: boolean;
  llmInputPricePer1M: number;
}

export interface CostResult {
  provider: Provider;
  monthlyCost: number;
  apiMonthlyCost: number;
  llmTokenMonthlyCost: number;
  effectivePer1k: number;
  recommendedTier: string;
  totalUnitsNeeded: number;
  effectiveMultiplier: number;
  avgTokensPerPage: number;
  breakdown: string;
  benchmark: BenchmarkMetric;
  effectiveSuccessRate: number;
  unusableOnTarget: boolean;
  suitabilityWarning?: string;
}

export const PROVIDERS = providersData as Provider[];
export const BENCHMARKS = benchmarksData.results as Record<string, BenchmarkMetric>;
export const BENCHMARK_META = benchmarksData.meta;
export const LIVE_RUNS: LiveRunLog[] =
  ((benchmarksData as Record<string, unknown>).liveRuns as LiveRunLog[]) ?? [];

const AVG_TOKENS_PER_PAGE = 2500;

export function calculateProviderCost(
  provider: Provider,
  input: CalculatorInput
): CostResult {
  const { monthlyPages, difficulty, outputFormat } = input;
  const baseMultiplier = provider.multipliers[difficulty];
  const jsonExtra = outputFormat === "json" ? provider.multipliers.jsonAddon : 0;
  const effectiveMultiplier = Number((baseMultiplier + jsonExtra).toFixed(2));

  const benchmark = BENCHMARKS[provider.id];
  const effectiveSuccessRate = benchmark.successRate[difficulty];

  let monthlyCost = 0;
  let recommendedTier = "Pay-as-you-go";
  let totalUnitsNeeded = Math.round(monthlyPages * effectiveMultiplier);
  let breakdown = "";

  if (provider.pricingModel === "tiered-credits") {
    let bestCost = Number.POSITIVE_INFINITY;
    let bestTierName = provider.tiers[0].name;

    for (const tier of provider.tiers) {
      const overageUnits = Math.max(0, totalUnitsNeeded - tier.includedUnits);
      const overageCost = (overageUnits / 1000) * provider.overagePer1kUnits;
      // Free tiers usually don't allow unlimited overage; penalize if over free limit
      if (tier.monthlyPrice === 0 && overageUnits > 0) {
        continue;
      }
      const total = tier.monthlyPrice + overageCost;
      if (total < bestCost) {
        bestCost = total;
        bestTierName =
          overageUnits > 0 ? `${tier.name} + overage` : tier.name;
      }
    }

    if (!Number.isFinite(bestCost)) {
      const last = provider.tiers[provider.tiers.length - 1];
      const overageUnits = Math.max(0, totalUnitsNeeded - last.includedUnits);
      bestCost =
        last.monthlyPrice + (overageUnits / 1000) * provider.overagePer1kUnits;
      bestTierName = `${last.name} + overage`;
    }

    monthlyCost = bestCost;
    recommendedTier = bestTierName;
    breakdown = `${monthlyPages.toLocaleString()} pages × ${effectiveMultiplier}x credits = ${totalUnitsNeeded.toLocaleString()} credits`;
  } else if (provider.pricingModel === "payg-per-1k") {
    let bestCost = Number.POSITIVE_INFINITY;
    let bestTierName = provider.tiers[0].name;

    for (const tier of provider.tiers) {
      const rate = tier.ratePer1k ?? provider.overagePer1kUnits;
      const effectiveRate = rate * effectiveMultiplier;
      const unitsCovered = tier.includedUnits;
      const extraPages = Math.max(0, monthlyPages - unitsCovered);
      const total =
        tier.monthlyPrice === 0
          ? (monthlyPages / 1000) * effectiveRate
          : Math.max(
              tier.monthlyPrice,
              (monthlyPages / 1000) * effectiveRate
            ) +
            (extraPages > 0 && tier.monthlyPrice > 0
              ? (extraPages / 1000) * (effectiveRate * 0.05)
              : 0);

      if (tier.monthlyPrice === 0 && tier.includedUnits > 0 && monthlyPages > tier.includedUnits) {
        continue;
      }

      if (total < bestCost) {
        bestCost = total;
        bestTierName = tier.name;
      }
    }

    monthlyCost = bestCost;
    recommendedTier = bestTierName;
    totalUnitsNeeded = monthlyPages;
    breakdown = `${monthlyPages.toLocaleString()} pages × $${(
      (monthlyCost / Math.max(monthlyPages, 1)) *
      1000
    ).toFixed(2)}/1k effective (${effectiveMultiplier}x difficulty factor)`;
  } else if (provider.pricingModel === "token-based") {
    const totalTokens = monthlyPages * AVG_TOKENS_PER_PAGE * effectiveMultiplier;
    totalUnitsNeeded = Math.round(totalTokens);
    const ratePer1M = totalTokens > 1_000_000_000 ? 0.045 : 0.05;
    if (totalTokens <= 10_000_000) {
      monthlyCost = 0;
      recommendedTier = "Free (10M tokens)";
    } else {
      monthlyCost = (totalTokens / 1_000_000) * ratePer1M;
      recommendedTier =
        totalTokens > 1_000_000_000 ? "Production Pack" : "Prototype Pack";
    }
    breakdown = `~${(totalTokens / 1_000_000).toFixed(1)}M tokens (${AVG_TOKENS_PER_PAGE.toLocaleString()} tok/page × ${effectiveMultiplier}x)`;
  } else if (provider.pricingModel === "self-hosted") {
    // VPS scaling with concurrency/volume
    const vpsCost =
      monthlyPages <= 25000
        ? 12
        : monthlyPages <= 150000
        ? 24
        : monthlyPages <= 500000
        ? 48
        : 96;
    const proxyCost = (monthlyPages / 1000) * effectiveMultiplier;
    monthlyCost = vpsCost + proxyCost;
    recommendedTier = `$${vpsCost}/mo VPS + Proxy`;
    totalUnitsNeeded = monthlyPages;
    breakdown = `$${vpsCost} VPS + $${proxyCost.toFixed(2)} residential proxy est. (excludes DevOps maintenance time)`;
  }

  // Round raw API cost cleanly
  const apiMonthlyCost = Number(monthlyCost.toFixed(2));
  const avgTokensPerPage = benchmark.avgTokensPerPage ?? AVG_TOKENS_PER_PAGE;
  const llmTokenMonthlyCost = input.usableRagMode
    ? Number(
        (
          ((monthlyPages * avgTokensPerPage) / 1_000_000) *
          input.llmInputPricePer1M
        ).toFixed(2)
      )
    : 0;

  let finalMonthlyCost = apiMonthlyCost;
  let unusableOnTarget = false;

  if (input.usableRagMode) {
    if (effectiveSuccessRate <= 0) {
      unusableOnTarget = true;
      finalMonthlyCost = Number.POSITIVE_INFINITY;
      breakdown = `Unusable on ${difficulty.toUpperCase()} (0% live pass rate — fake 200 stubs / timeouts pollute RAG index)`;
    } else {
      const passFraction = effectiveSuccessRate / 100;
      finalMonthlyCost = Number(
        ((apiMonthlyCost + llmTokenMonthlyCost) / passFraction).toFixed(2)
      );
      breakdown = `($${apiMonthlyCost.toFixed(2)} API + $${llmTokenMonthlyCost.toFixed(
        2
      )} LLM @ ${avgTokensPerPage.toLocaleString()} tok/pg) ÷ ${effectiveSuccessRate}% pass = $${finalMonthlyCost.toFixed(
        2
      )}/mo`;
    }
  }

  const effectivePer1k =
    !unusableOnTarget && monthlyPages > 0
      ? Number(((finalMonthlyCost / monthlyPages) * 1000).toFixed(2))
      : Number.POSITIVE_INFINITY;

  let suitabilityWarning: string | undefined;
  if (unusableOnTarget) {
    suitabilityWarning = `0% live pass rate on ${difficulty.toUpperCase()} targets (WAF stub / timeout) — unsuitable without upgrading to an enterprise unlocker or stealth proxy tier.`;
  } else if (effectiveSuccessRate < 75) {
    suitabilityWarning = `Low reliability (${effectiveSuccessRate}%) on ${difficulty.toUpperCase()} targets — expect retries or silent RAG index pollution.`;
  } else if (outputFormat === "json" && !provider.features.nativeJson) {
    suitabilityWarning =
      "No native JSON schema extraction — requires your own LLM post-processing call.";
  }

  return {
    provider,
    monthlyCost: finalMonthlyCost,
    apiMonthlyCost,
    llmTokenMonthlyCost,
    effectivePer1k,
    recommendedTier,
    totalUnitsNeeded,
    effectiveMultiplier,
    avgTokensPerPage,
    breakdown,
    benchmark,
    effectiveSuccessRate,
    unusableOnTarget,
    suitabilityWarning,
  };
}

export function calculateAll(input: CalculatorInput): CostResult[] {
  return PROVIDERS.filter((p) => {
    if (!input.includeSelfHosted && p.category === "self-hosted") return false;
    if (input.requireMcp && !p.features.nativeMcp) return false;
    return true;
  })
    .map((p) => calculateProviderCost(p, input))
    .sort((a, b) => {
      if (a.unusableOnTarget !== b.unusableOnTarget) {
        return a.unusableOnTarget ? 1 : -1;
      }
      const aReliable = a.effectiveSuccessRate >= 80 ? 0 : 1;
      const bReliable = b.effectiveSuccessRate >= 80 ? 0 : 1;
      if (aReliable !== bReliable) return aReliable - bReliable;
      return a.monthlyCost - b.monthlyCost;
    });
}

export interface ComparisonPair {
  slug: string;
  a: Provider;
  b: Provider;
}

export function getAllComparisonPairs(): ComparisonPair[] {
  const pairs: ComparisonPair[] = [];
  for (let i = 0; i < PROVIDERS.length; i++) {
    for (let j = i + 1; j < PROVIDERS.length; j++) {
      pairs.push({
        slug: `${PROVIDERS[i].slug}-vs-${PROVIDERS[j].slug}`,
        a: PROVIDERS[i],
        b: PROVIDERS[j],
      });
    }
  }
  return pairs;
}

export function getComparisonPairBySlug(slug: string): ComparisonPair | undefined {
  return getAllComparisonPairs().find((p) => p.slug === slug);
}

export function formatCurrency(amount: number): string {
  if (!Number.isFinite(amount)) return "Unusable";
  if (amount === 0) return "$0";
  if (amount < 10) return `$${amount.toFixed(2)}`;
  return `$${Math.round(amount).toLocaleString()}`;
}

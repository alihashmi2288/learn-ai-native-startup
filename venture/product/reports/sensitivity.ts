/**
 * Step 36 — Sensitivity Runner for Review Rate, Model Mix & Context Length.
 */

export interface SensitivityScenario {
  readonly label: string;
  readonly reviewMinutes: number;
  readonly modelCostUsd: number;
  readonly contextMultiplier: number;
  readonly runtimeCostUsd: number;
  readonly directCostUsd: number;
  readonly contributionIUsd: number;
}

function round4(n: number): number {
  return Math.round((n + Number.EPSILON) * 10_000) / 10_000;
}

export function runSensitivityMatrix(input?: {
  readonly pricePerAcceptedJobUsd?: number;
  readonly reviewerHourlyCostUsd?: number;
  readonly baseRuntimeUsd?: number;
}): {
  readonly scenarios: readonly SensitivityScenario[];
  readonly biggestLever: "review_minutes" | "model_mix" | "context_length";
} {
  const price = input?.pricePerAcceptedJobUsd ?? 4.0;
  const hourly = input?.reviewerHourlyCostUsd ?? 24.0;
  const baseRuntime = input?.baseRuntimeUsd ?? 0.016;

  const defs = [
    // Review time sweep (keeping economy model & 1× context)
    { label: "review=0m (self-serve)", reviewMinutes: 0, modelCostUsd: 0.004, contextMultiplier: 1 },
    { label: "review=2m", reviewMinutes: 2, modelCostUsd: 0.004, contextMultiplier: 1 },
    { label: "review=5m (base QA)", reviewMinutes: 5, modelCostUsd: 0.004, contextMultiplier: 1 },
    { label: "review=10m (heavy QA)", reviewMinutes: 10, modelCostUsd: 0.004, contextMultiplier: 1 },
    // Model mix sweep (keeping 5m QA)
    { label: "model=free-tier ($0)", reviewMinutes: 5, modelCostUsd: 0.0, contextMultiplier: 1 },
    { label: "model=frontier ($0.04)", reviewMinutes: 5, modelCostUsd: 0.04, contextMultiplier: 1 },
    // Context length sweep (keeping 5m QA & economy model)
    { label: "context=2x", reviewMinutes: 5, modelCostUsd: 0.004, contextMultiplier: 2 },
    { label: "context=4x", reviewMinutes: 5, modelCostUsd: 0.004, contextMultiplier: 4 },
  ];

  const scenarios: SensitivityScenario[] = defs.map((d) => {
    const model = d.modelCostUsd * d.contextMultiplier;
    const review = (d.reviewMinutes / 60) * hourly;
    const direct = model + baseRuntime + review;
    return {
      label: d.label,
      reviewMinutes: d.reviewMinutes,
      modelCostUsd: round4(model),
      contextMultiplier: d.contextMultiplier,
      runtimeCostUsd: round4(baseRuntime),
      directCostUsd: round4(direct),
      contributionIUsd: round4(price - direct),
    };
  });

  const reviewSpread =
    Math.max(...scenarios.slice(0, 4).map((s) => s.contributionIUsd)) -
    Math.min(...scenarios.slice(0, 4).map((s) => s.contributionIUsd));
  const modelSpread =
    Math.max(...scenarios.slice(4, 6).map((s) => s.contributionIUsd)) -
    Math.min(...scenarios.slice(4, 6).map((s) => s.contributionIUsd));
  const contextSpread =
    Math.max(...scenarios.slice(6, 8).map((s) => s.contributionIUsd)) -
    Math.min(...scenarios.slice(6, 8).map((s) => s.contributionIUsd));

  const biggestLever =
    reviewSpread >= modelSpread && reviewSpread >= contextSpread
      ? "review_minutes"
      : modelSpread >= contextSpread
        ? "model_mix"
        : "context_length";

  return { scenarios, biggestLever };
}

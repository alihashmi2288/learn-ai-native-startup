// Published per-million token rates used for ScopePilot's Step 6 eval cost math.
// Checked date: 2026-12-19. Verify against current provider pricing pages before production.

export type ModelPricing = {
  id: string;
  label: string;
  tier: "frontier_or_standard" | "economy";
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
  checkedDate: string;
  sourceNote: string;
};

export const MODEL_PRICES: Record<string, ModelPricing> = {
  "claude-sonnet-4-5": {
    id: "claude-sonnet-4-5",
    label: "Claude Sonnet 4.5 (Standard reference)",
    tier: "frontier_or_standard",
    inputPerMillionUsd: 3.0,
    outputPerMillionUsd: 15.0,
    checkedDate: "2026-12-19",
    sourceNote: "Published standard Sonnet-class rate ($3/M input, $15/M output)",
  },
  "gemini-3.5-flash-lite": {
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite (Economy / Free Tier)",
    tier: "economy",
    inputPerMillionUsd: 0.1,
    outputPerMillionUsd: 0.4,
    checkedDate: "2026-12-19",
    sourceNote: "Illustrative economy-tier rate for cost comparison; free tier bills $0.00 in Step 2",
  },
};

export function computeCostUsd(
  modelKey: string,
  inputTokens: number,
  outputTokens: number,
): number {
  const pricing = MODEL_PRICES[modelKey];
  if (!pricing) {
    throw new Error(`Unknown model pricing key: ${modelKey}`);
  }
  const inputCost = (inputTokens * pricing.inputPerMillionUsd) / 1_000_000;
  const outputCost = (outputTokens * pricing.outputPerMillionUsd) / 1_000_000;
  return Number((inputCost + outputCost).toFixed(6));
}

// Effective cost per job including human rework cost for failed cases.
export function computeEffectiveCostPerJob(
  avgModelCostUsd: number,
  failureRate: number,
  reworkCostPerFailureUsd: number,
): number {
  return Number((avgModelCostUsd + failureRate * reworkCostPerFailureUsd).toFixed(6));
}

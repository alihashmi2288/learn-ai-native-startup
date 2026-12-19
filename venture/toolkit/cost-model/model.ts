// Deterministic unit-economics cost model for ScopePilot (Step 13).
// Prices dated 2026-12-19. Every assumption is labelled measured | quoted | guessed.

export type EvidenceLabel = "measured" | "quoted" | "guessed";

export type WorkItem = {
  id: string;
  label: string;
  usesModel: boolean;
  modelKey: "gemini-3.5-flash-lite" | "claude-sonnet-4-5" | "none";
  inputTokens: number;
  outputTokens: number;
  callsPerJob: number;
  evidence: EvidenceLabel;
  source: string;
};

export type ModelRate = {
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
  checkedDate: string;
};

export const MODEL_RATES: Record<"gemini-3.5-flash-lite" | "claude-sonnet-4-5", ModelRate> = {
  "gemini-3.5-flash-lite": {
    inputPerMillionUsd: 0.1,
    outputPerMillionUsd: 0.4,
    checkedDate: "2026-12-19",
  },
  "claude-sonnet-4-5": {
    inputPerMillionUsd: 3.0,
    outputPerMillionUsd: 15.0,
    checkedDate: "2026-12-19",
  },
};

export type JobAssumptions = {
  workItems: WorkItem[];
  runtimeCostPerJobUsd: number;
  runtimeEvidence: EvidenceLabel;
  reviewMinutesPerJob: number;
  reviewMinutesEvidence: EvidenceLabel;
  reviewerHourlyCostUsd: number;
  reviewerRateEvidence: EvidenceLabel;
  pricePerJobUsd: number;
  priceEvidence: EvidenceLabel;
  jobsPerCustomerPerMonth: number;
  volumeEvidence: EvidenceLabel;
};

// Default planning model for ScopePilot (using standard Sonnet-class pricing as a
// conservative paid-production stress test, NOT free-tier $0).
export const DEFAULT_JOB_ASSUMPTIONS: JobAssumptions = {
  workItems: [
    {
      id: "scope_risk_triage",
      label: "Triage raw brief against R1–R6",
      usesModel: true,
      modelKey: "claude-sonnet-4-5",
      inputTokens: 1200,
      outputTokens: 250,
      callsPerJob: 1,
      evidence: "guessed",
      source: "Estimate before live Step 18 triage trace",
    },
    {
      id: "scope_draft",
      label: "Draft scope, milestones & exclusions",
      usesModel: true,
      modelKey: "claude-sonnet-4-5",
      inputTokens: 548, // Measured from Step 2 trace.json (202 + 346)
      outputTokens: 350,
      callsPerJob: 1,
      evidence: "measured",
      source: "Input tokens from Step 2 trace.json (202 + 346); output estimate conservative",
    },
    {
      id: "calculate_scope_quote",
      label: "Deterministic quote math (code)",
      usesModel: false,
      modelKey: "none",
      inputTokens: 0,
      outputTokens: 0,
      callsPerJob: 1,
      evidence: "measured",
      source: "venture/toolkit/calculate-scope-quote/quote.ts (plain code, zero tokens)",
    },
    {
      id: "followup_draft",
      label: "Client follow-up message draft",
      usesModel: true,
      modelKey: "gemini-3.5-flash-lite",
      inputTokens: 900,
      outputTokens: 180,
      callsPerJob: 1,
      evidence: "guessed",
      source: "Estimate routed to economy model",
    },
  ],
  runtimeCostPerJobUsd: 0.005,
  runtimeEvidence: "guessed",
  reviewMinutesPerJob: 5,
  reviewMinutesEvidence: "guessed",
  reviewerHourlyCostUsd: 24,
  reviewerRateEvidence: "guessed",
  pricePerJobUsd: 4.0,
  priceEvidence: "guessed",
  jobsPerCustomerPerMonth: 5,
  volumeEvidence: "guessed",
};

export type JobCostBreakdown = {
  modelCostUsd: number;
  runtimeCostUsd: number;
  reviewCostUsd: number;
  totalCostUsd: number;
  pricePerJobUsd: number;
  contributionIUsd: number;
  contributionMarginPct: number;
  monthlyRevenueUsd: number;
  monthlyCostUsd: number;
  monthlyContributionIUsd: number;
};

function round4(value: number): number {
  return Math.round(value * 10000) / 10000;
}

export function calculateJobEconomics(assumptions: JobAssumptions): JobCostBreakdown {
  let modelCost = 0;

  for (const item of assumptions.workItems) {
    if (!item.usesModel || item.modelKey === "none") continue;
    const rate = MODEL_RATES[item.modelKey];
    const perCall =
      (item.inputTokens * rate.inputPerMillionUsd) / 1_000_000 +
      (item.outputTokens * rate.outputPerMillionUsd) / 1_000_000;
    modelCost += perCall * item.callsPerJob;
  }

  const modelCostUsd = round4(modelCost);
  const runtimeCostUsd = round4(assumptions.runtimeCostPerJobUsd);
  const reviewCostUsd = round4(
    (assumptions.reviewMinutesPerJob / 60) * assumptions.reviewerHourlyCostUsd,
  );
  const totalCostUsd = round4(modelCostUsd + runtimeCostUsd + reviewCostUsd);
  const contributionIUsd = round4(assumptions.pricePerJobUsd - totalCostUsd);
  const contributionMarginPct =
    assumptions.pricePerJobUsd > 0
      ? round4((contributionIUsd / assumptions.pricePerJobUsd) * 100)
      : 0;

  const jobs = assumptions.jobsPerCustomerPerMonth;
  return {
    modelCostUsd,
    runtimeCostUsd,
    reviewCostUsd,
    totalCostUsd,
    pricePerJobUsd: round4(assumptions.pricePerJobUsd),
    contributionIUsd,
    contributionMarginPct,
    monthlyRevenueUsd: round4(assumptions.pricePerJobUsd * jobs),
    monthlyCostUsd: round4(totalCostUsd * jobs),
    monthlyContributionIUsd: round4(contributionIUsd * jobs),
  };
}

export function sensitivityCheck(
  base: JobAssumptions,
  factor: number,
  field: "reviewMinutesPerJob" | "runtimeCostPerJobUsd" | "modelTokens",
): JobCostBreakdown {
  if (field === "reviewMinutesPerJob") {
    return calculateJobEconomics({
      ...base,
      reviewMinutesPerJob: base.reviewMinutesPerJob * factor,
    });
  }
  if (field === "runtimeCostPerJobUsd") {
    return calculateJobEconomics({
      ...base,
      runtimeCostPerJobUsd: base.runtimeCostPerJobUsd * factor,
    });
  }
  return calculateJobEconomics({
    ...base,
    workItems: base.workItems.map((w) => ({
      ...w,
      inputTokens: Math.round(w.inputTokens * factor),
      outputTokens: Math.round(w.outputTokens * factor),
    })),
  });
}

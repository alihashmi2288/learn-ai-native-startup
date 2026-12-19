import { describe, expect, it } from "vitest";
import {
  calculateJobEconomics,
  DEFAULT_JOB_ASSUMPTIONS,
  sensitivityCheck,
  type JobAssumptions,
} from "./model.ts";

describe("ScopePilot cost model (Step 13)", () => {
  it("1. computes job cost as exact sum of model + runtime + review (hand-worked)", () => {
    const simple: JobAssumptions = {
      workItems: [
        {
          id: "draft",
          label: "Draft",
          usesModel: true,
          modelKey: "claude-sonnet-4-5",
          inputTokens: 100_000, // $0.30
          outputTokens: 10_000, // $0.15
          callsPerJob: 1,
          evidence: "measured",
          source: "Hand-worked test case",
        },
        {
          id: "math",
          label: "Quote math",
          usesModel: false,
          modelKey: "none",
          inputTokens: 0,
          outputTokens: 0,
          callsPerJob: 1,
          evidence: "measured",
          source: "Plain code",
        },
      ],
      runtimeCostPerJobUsd: 0.05,
      runtimeEvidence: "guessed",
      reviewMinutesPerJob: 6, // 0.1 hr * $30 = $3.00
      reviewMinutesEvidence: "measured",
      reviewerHourlyCostUsd: 30,
      reviewerRateEvidence: "quoted",
      pricePerJobUsd: 8.0,
      priceEvidence: "guessed",
      jobsPerCustomerPerMonth: 5,
      volumeEvidence: "guessed",
    };

    const result = calculateJobEconomics(simple);
    expect(result.modelCostUsd).toBe(0.45);
    expect(result.runtimeCostUsd).toBe(0.05);
    expect(result.reviewCostUsd).toBe(3.0);
    expect(result.totalCostUsd).toBe(3.5);
    expect(result.contributionIUsd).toBe(4.5);
    expect(result.monthlyRevenueUsd).toBe(40.0);
    expect(result.monthlyContributionIUsd).toBe(22.5);
  });

  it("2. shows negative Contribution I when price is below cost", () => {
    const result = calculateJobEconomics({
      ...DEFAULT_JOB_ASSUMPTIONS,
      pricePerJobUsd: 1.0, // Below ~$2.02 cost
    });

    expect(result.contributionIUsd).toBeLessThan(0);
    expect(result.monthlyContributionIUsd).toBeLessThan(0);
  });

  it("3. sensitivity check changes only the targeted line", () => {
    const base = calculateJobEconomics(DEFAULT_JOB_ASSUMPTIONS);
    const doubleReview = sensitivityCheck(DEFAULT_JOB_ASSUMPTIONS, 2, "reviewMinutesPerJob");
    const halfModel = sensitivityCheck(DEFAULT_JOB_ASSUMPTIONS, 0.5, "modelTokens");

    expect(doubleReview.modelCostUsd).toBe(base.modelCostUsd);
    expect(doubleReview.runtimeCostUsd).toBe(base.runtimeCostUsd);
    expect(doubleReview.reviewCostUsd).toBeCloseTo(base.reviewCostUsd * 2, 4);

    expect(halfModel.reviewCostUsd).toBe(base.reviewCostUsd);
    expect(halfModel.runtimeCostUsd).toBe(base.runtimeCostUsd);
    expect(halfModel.modelCostUsd).toBeCloseTo(base.modelCostUsd * 0.5, 4);
  });

  it("4. every default input carries a valid measured | quoted | guessed label", () => {
    const valid = new Set(["measured", "quoted", "guessed"]);
    for (const item of DEFAULT_JOB_ASSUMPTIONS.workItems) {
      expect(valid.has(item.evidence)).toBe(true);
    }
    expect(valid.has(DEFAULT_JOB_ASSUMPTIONS.runtimeEvidence)).toBe(true);
    expect(valid.has(DEFAULT_JOB_ASSUMPTIONS.reviewMinutesEvidence)).toBe(true);
    expect(valid.has(DEFAULT_JOB_ASSUMPTIONS.reviewerRateEvidence)).toBe(true);
    expect(valid.has(DEFAULT_JOB_ASSUMPTIONS.priceEvidence)).toBe(true);
    expect(valid.has(DEFAULT_JOB_ASSUMPTIONS.volumeEvidence)).toBe(true);
  });
});

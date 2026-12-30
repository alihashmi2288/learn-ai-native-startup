import { describe, expect, it } from "vitest";
import {
  DEFAULT_SCOPEBRIM_SCENARIOS,
  calculateBreakEvenUnits,
  calculateMultiRoundDilution,
  calculateRunwayMonths,
  compareBuildVsRent,
  runTwelveMonthModel,
} from "../../reports/financial-model.js";

describe("Step 49 — Financial Model, Build-vs-Rent & Cap-Table Dilution", () => {
  it("computes break-even units (Q1: $9,000 / $6 = 1,500) and runway (Q2: $120,000 / $15,000 = 8)", () => {
    expect(calculateBreakEvenUnits(9000, 6)).toBe(1500);
    expect(calculateBreakEvenUnits(9000, 0)).toBeNull();
    expect(calculateBreakEvenUnits(9000, -2)).toBeNull();

    expect(calculateRunwayMonths(120000, 15000)).toBe(8);
    expect(calculateRunwayMonths(120000, 0)).toBeNull();
    expect(calculateRunwayMonths(120000, -500)).toBeNull();
  });

  it("decides build vs. rent strictly on total monthly cost including running costs (Q3 / 37.7)", () => {
    // Low volume (20 jobs/mo): renting beats fixed build ops cost
    const lowVol = compareBuildVsRent({
      monthlyJobs: 20,
      buildFixedMonthlyUsd: 400, // infra + ops time
      buildVarPerJobUsd: 0.02,
      rentBaseMonthlyUsd: 25,
      rentVarPerJobUsd: 0.25,
    });
    expect(lowVol.winner).toBe("RENT");
    expect(lowVol.crossoverJobsPerMonth).toBe(Math.ceil((400 - 25) / (0.25 - 0.02)));

    // High volume (2,500 jobs/mo): own platform beats rented per-job fees
    const highVol = compareBuildVsRent({
      monthlyJobs: 2500,
      buildFixedMonthlyUsd: 400,
      buildVarPerJobUsd: 0.02,
      rentBaseMonthlyUsd: 25,
      rentVarPerJobUsd: 0.25,
    });
    expect(highVol.winner).toBe("BUILD");
    expect(highVol.buildTotalMonthlyUsd).toBe(450);
    expect(highVol.rentTotalMonthlyUsd).toBe(650);
  });

  it("runs all three 12-month scenarios (slow, expected, fast) with labelled assumptions & earning-route timing", () => {
    const [slow, expected, fast] = DEFAULT_SCOPEBRIM_SCENARIOS.map(runTwelveMonthModel);
    expect(slow?.months).toHaveLength(12);
    expect(expected?.months).toHaveLength(12);
    expect(fast?.months).toHaveLength(12);

    // Ordering: fast > expected > slow ending cash
    expect((fast?.endingCashMonth12Usd ?? 0) > (expected?.endingCashMonth12Usd ?? 0)).toBe(true);
    expect((expected?.endingCashMonth12Usd ?? 0) > (slow?.endingCashMonth12Usd ?? 0)).toBe(true);

    // Services earn before training (Q12: services -> recurring -> training)
    const expM2 = expected?.months[1];
    const expM9 = expected?.months[8];
    expect(expM2?.servicesRevenueUsd).toBeGreaterThan(0);
    expect(expM2?.trainingRevenueUsd).toBe(0);
    expect(expM9?.trainingRevenueUsd).toBeGreaterThan(0);
  });

  it("computes multi-round dilution across 3 rounds and matches Q11 (100 * 0.80 * 0.75 = 60%)", () => {
    // Q11 exact check (no option pool): sell 20% then 25% -> 60% left
    const q11 = calculateMultiRoundDilution([
      { roundName: "Round 1", preMoneyUsd: 4_000_000, amountRaisedUsd: 1_000_000, optionPoolPostMoneyPct: 0 },
      { roundName: "Round 2", preMoneyUsd: 9_000_000, amountRaisedUsd: 3_000_000, optionPoolPostMoneyPct: 0 },
    ]);
    expect(q11[0]?.foundersPct).toBe(100);
    expect(q11[1]?.foundersPct).toBe(80);
    expect(q11[2]?.foundersPct).toBe(60);

    // Full 3-round illustrative table with 10% Round 1 option pool
    const threeRounds = calculateMultiRoundDilution([
      { roundName: "Pre-Seed", preMoneyUsd: 2_000_000, amountRaisedUsd: 500_000, optionPoolPostMoneyPct: 0.1 }, // 20% inv + 10% pool
      { roundName: "Seed", preMoneyUsd: 8_000_000, amountRaisedUsd: 2_000_000, optionPoolPostMoneyPct: 0.05 }, // 20% inv + 5% top-up
      { roundName: "Series A", preMoneyUsd: 24_000_000, amountRaisedUsd: 6_000_000, optionPoolPostMoneyPct: 0.0 }, // 20% inv
    ]);
    expect(threeRounds).toHaveLength(4);
    expect(threeRounds[1]?.foundersPct).toBe(70);
    expect(threeRounds[2]?.foundersPct).toBe(52.5);
    expect(threeRounds[3]?.foundersPct).toBe(42);
    expect(threeRounds[3]?.totalPct).toBeCloseTo(100, 1);
  });
});

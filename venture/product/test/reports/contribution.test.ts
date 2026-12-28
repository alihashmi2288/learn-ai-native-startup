import { describe, expect, it } from "vitest";
import {
  buildContributionStatement,
  calculateAcquisitionMetrics,
  calculatePriceFloor,
  reconcileWithBills,
} from "../../reports/contribution.js";
import { runSensitivityMatrix } from "../../reports/sensitivity.js";

describe("Step 36 — Unit Economics, Reconciliation & Sensitivity", () => {
  it("computes Contribution I and II accurately with privacy Container as its own line", () => {
    const stmt = buildContributionStatement(
      [
        {
          companyId: "comp-a",
          workerId: "proposal-worker-v1",
          revenueUsd: 1200,
          modelCostUsd: 200,
          runtimeCostUsd: 60,
          privacyContainerCostUsd: 40, // own line!
          reviewMinutes: 1050, // 17.5 hrs × $24 = $420
          reviewerHourlyCostUsd: 24,
        },
      ],
      80
    );

    const row = stmt.byCustomer[0]!;
    expect(row.privacyContainerCostUsd).toBe(40);
    expect(row.totalDirectCostUsd).toBe(720);
    expect(row.contributionIUsd).toBe(480); // 1200 - 300 - 420
    expect(row.contributionIIUsd).toBe(400); // 480 - 80
    expect(stmt.byWorker[0]?.key).toBe("proposal-worker-v1");
  });

  it("reconciles provider bills and flags differences over 5%", () => {
    const rec = reconcileWithBills([
      { provider: "cloudflare", statementUsd: 20, actualBillUsd: 20.5 }, // 2.44% -> ok
      { provider: "model_provider", statementUsd: 100, actualBillUsd: 118 }, // 15.25% -> explain
    ]);
    expect(rec[0]?.status).toBe("WITHIN_5PCT");
    expect(rec[1]?.status).toBe("EXPLAIN_VARIANCE");
    expect(rec[1]?.diffUsd).toBe(18);
  });

  it("computes margin-based price floors (never markup) and acquisition metrics", () => {
    expect(calculatePriceFloor(4, 60)).toBe(10); // $4 / 0.40 = $10
    expect(calculatePriceFloor(2.02, 50)).toBe(4.04);
    expect(calculatePriceFloor(2.02, 70)).toBe(6.73);

    const acq = calculateAcquisitionMetrics({
      outreachSpendUsd: 6000,
      customersWon: 4,
      monthlyContributionPerCustomerUsd: 500,
      expectedMonthsRetained: 12,
    });
    expect(acq.cacUsd).toBe(1500);
    expect(acq.ltvUsd).toBe(6000);
    expect(acq.paybackMonths).toBe(3);
    expect(acq.sampleWarning).toContain("SMALL_SAMPLE");

    const zero = calculateAcquisitionMetrics({
      outreachSpendUsd: 0,
      customersWon: 0,
      monthlyContributionPerCustomerUsd: 20,
      expectedMonthsRetained: 12,
    });
    expect(zero.cacUsd).toBeNull();
    expect(zero.paybackMonths).toBeNull();
    expect(zero.sampleWarning).toContain("INSUFFICIENT_DATA");
  });

  it("sensitivity runner proves review_minutes is the biggest lever when QA is included", () => {
    const result = runSensitivityMatrix();
    expect(result.biggestLever).toBe("review_minutes");
    const zeroMin = result.scenarios.find((s) => s.reviewMinutes === 0)!;
    const tenMin = result.scenarios.find((s) => s.reviewMinutes === 10)!;
    expect(zeroMin.contributionIUsd).toBeGreaterThan(3.9);
    expect(tenMin.contributionIUsd).toBeLessThan(0); // flips negative at 10m QA!
  });
});

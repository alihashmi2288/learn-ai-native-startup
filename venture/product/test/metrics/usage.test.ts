import { describe, expect, it } from "vitest";
import type { TenantContext } from "../../src/dsor/types.js";
import { UsageLedger, buildWeeklyReport, createCorrelationId } from "../../src/metrics/usage.js";

const companyA: TenantContext = { companyId: "company-a", userId: "u-a", role: "owner", verifiedToken: true };
const companyB: TenantContext = { companyId: "company-b", userId: "u-b", role: "owner", verifiedToken: true };

describe("Step 25 — Usage Rows, Correlation IDs & Weekly Report", () => {
  it("records one usage row per job with correlation ID and isolates tenants strictly", () => {
    const ledger = new UsageLedger();
    const corrA = createCorrelationId();
    const corrB = createCorrelationId();

    ledger.recordUsage(companyA, {
      jobId: "job-1",
      correlationId: corrA,
      kindOfWork: "storefront_mvp",
      model: "gemini-3.5-flash-lite",
      tokensIn: 900,
      tokensOut: 600,
      costUsd: 0.0117,
      reviewMinutes: 5,
      outcome: "accepted",
      cohortWeek: "2026-W51",
    });

    ledger.recordUsage(companyB, {
      jobId: "job-2",
      correlationId: corrB,
      kindOfWork: "simple_scope",
      model: "gemini-3.5-flash-lite",
      tokensIn: 550,
      tokensOut: 380,
      costUsd: 0.00735,
      reviewMinutes: 3,
      outcome: "corrected",
      cohortWeek: "2026-W51",
    });

    const aRows = ledger.listForCompany(companyA);
    expect(aRows.length).toBe(1);
    expect(aRows[0]?.correlationId).toBe(corrA);
    expect(aRows[0]?.companyId).toBe("company-a");

    const bRows = ledger.listForCompany(companyB);
    expect(bRows.length).toBe(1);
    expect(bRows[0]?.companyId).toBe("company-b");
  });

  it("computes verified autonomy rate accurately (130 / 200 = 0.65)", () => {
    const ledger = new UsageLedger();
    for (let i = 0; i < 200; i++) {
      ledger.recordUsage(companyA, {
        jobId: `j-${i}`,
        correlationId: createCorrelationId(),
        kindOfWork: "simple_scope",
        model: "gemini-3.5-flash-lite",
        tokensIn: 550,
        tokensOut: 380,
        costUsd: 0.01,
        reviewMinutes: 4,
        outcome: i < 130 ? "accepted" : "corrected",
        cohortWeek: "2026-W51",
      });
    }
    const report = buildWeeklyReport(ledger.listAllForOperatorReport());
    expect(report.totalJobs).toBe(200);
    expect(report.acceptedWithoutCorrection).toBe(130);
    expect(report.corrected).toBe(70);
    expect(report.verifiedAutonomyRate).toBe(0.65);
  });

  it("produces synthetic 50-job baseline weekly report cleanly", () => {
    const ledger = new UsageLedger();
    for (let i = 0; i < 50; i++) {
      const ctx = i % 2 === 0 ? companyA : companyB;
      ledger.recordUsage(ctx, {
        jobId: `syn-${i}`,
        correlationId: createCorrelationId(),
        kindOfWork: i < 20 ? "simple_scope" : i < 40 ? "storefront_mvp" : "complex_api",
        model: "gemini-3.5-flash-lite",
        tokensIn: i < 20 ? 550 : i < 40 ? 900 : 1600,
        tokensOut: i < 20 ? 380 : i < 40 ? 620 : 980,
        costUsd: 0.01164,
        reviewMinutes: 5,
        outcome: i % 5 === 0 ? "corrected" : "accepted",
        cohortWeek: i < 25 ? "2026-W50" : "2026-W51",
      });
    }
    const report = buildWeeklyReport(ledger.listAllForOperatorReport());
    expect(report.activeCompanies).toBe(2);
    expect(report.totalJobs).toBe(50);
    expect(report.verifiedAutonomyRate).toBe(0.8);
    expect(report.cohorts["2026-W50"]?.jobs).toBe(25);
    expect(report.cohorts["2026-W51"]?.jobs).toBe(25);
  });
});

import { describe, expect, it } from "vitest";
import { calculateMilestoneSchedule } from "../../src/tools/milestone-schedule.js";
import {
  LearningBudgetTracker,
  ReleaseManager,
} from "../../src/learning/releases.js";

describe("Step 44 — Releases, Canary, Rollback, Budget & Zero-Model Typed Tool", () => {
  it("freezes immutable releases, blocks failed privacy canary, routes ~10% per company, and rolls back auto/manual", () => {
    const mgr = new ReleaseManager();

    // Privacy canary suite failure AND eval gate failure MUST block promotion
    expect(
      mgr.createImmutableRelease({
        releaseId: "rel-bad",
        companyId: "comp-a",
        version: 1,
        candidateIds: ["cand-1"],
        gatedSummary: "failed privacy canary",
        evalGatePassed: true,
        approvedBy: "founder",
        privacyCanarySuitePassed: false,
      })
    ).toEqual({ ok: false, reason: "PRIVACY_CANARY_FAILED" });

    expect(
      mgr.createImmutableRelease({
        releaseId: "rel-ungated",
        companyId: "comp-a",
        version: 1,
        candidateIds: ["cand-1"],
        gatedSummary: "failed Step 43 eval gate",
        evalGatePassed: false,
        approvedBy: "founder",
        privacyCanarySuitePassed: true,
      })
    ).toEqual({ ok: false, reason: "EVAL_GATE_FAILED" });

    // Create v1 (active) for comp-a & comp-b
    const r1A = mgr.createImmutableRelease({
      releaseId: "rel-a-v1",
      companyId: "comp-a",
      version: 1,
      candidateIds: [],
      gatedSummary: "baseline",
      evalGatePassed: true,
      approvedBy: "founder",
      privacyCanarySuitePassed: true,
    });
    expect(r1A.ok && Object.isFrozen(r1A.release)).toBe(true);
    expect(r1A.ok && Object.isFrozen(r1A.release.candidateIds)).toBe(true);

    mgr.createImmutableRelease({
      releaseId: "rel-b-v1",
      companyId: "comp-b",
      version: 1,
      candidateIds: [],
      gatedSummary: "baseline b",
      evalGatePassed: true,
      approvedBy: "founder",
      privacyCanarySuitePassed: true,
    });

    // Create v2 candidate for comp-a and canary at 10%
    mgr.createImmutableRelease({
      releaseId: "rel-a-v2",
      companyId: "comp-a",
      version: 2,
      candidateIds: ["L-12"],
      gatedSummary: "4/5 held-out",
      evalGatePassed: true,
      approvedBy: "founder",
      privacyCanarySuitePassed: true,
    });
    mgr.startCanary("comp-a", "rel-a-v2", 0.1);

    // Company B NEVER receives Company A's canary release
    expect(() => mgr.startCanary("comp-b", "rel-a-v2", 0.1)).toThrow("CROSS_COMPANY_RELEASE_FORBIDDEN");
    expect(mgr.pickReleaseForAssignment("comp-b", "job-1")).toBe("rel-b-v1");

    // Across 200 assignments for comp-a, ~10% hit rel-a-v2 (sanity band 5%–20%)
    let canaryHits = 0;
    for (let i = 0; i < 200; i++) {
      if (mgr.pickReleaseForAssignment("comp-a", `job-${i}`) === "rel-a-v2") canaryHits += 1;
    }
    expect(canaryHits).toBeGreaterThanOrEqual(5);
    expect(canaryHits).toBeLessThanOrEqual(45);

    // Worse canary triggers automatic rollback
    const evalBad = mgr.evaluateCanary(
      "comp-a",
      { verifiedAutonomyRate: 0.72, costPerJobUsd: 0.02 },
      { verifiedAutonomyRate: 0.65, costPerJobUsd: 0.02 }
    );
    expect(evalBad).toEqual({ action: "ROLLBACK", activeReleaseId: "rel-a-v1" });

    // Promoting a healthy canary then manually rolling back restores previousReleaseId in 1 step
    mgr.startCanary("comp-a", "rel-a-v2", 0.1);
    const evalGood = mgr.evaluateCanary(
      "comp-a",
      { verifiedAutonomyRate: 0.72, costPerJobUsd: 0.02 },
      { verifiedAutonomyRate: 0.78, costPerJobUsd: 0.015 }
    );
    expect(evalGood).toEqual({ action: "PROMOTE", activeReleaseId: "rel-a-v2" });
    expect(mgr.manualRollback("comp-a", "Post-rollout check")).toEqual({
      ok: true,
      activeReleaseId: "rel-a-v1",
    });
  });

  it("stops dreaming on budget exhaustion or 3 consecutive empty dreams", () => {
    const budget = new LearningBudgetTracker();
    budget.init("comp-a", 2.0);
    expect(budget.canDream("comp-a")).toEqual({ allowed: true });

    budget.recordDreamRun("comp-a", 0.25, 0);
    budget.recordDreamRun("comp-a", 0.25, 0);
    budget.recordDreamRun("comp-a", 0.25, 0);
    expect(budget.canDream("comp-a")).toEqual({
      allowed: false,
      reason: "CONSECUTIVE_EMPTY_DREAMS_STOP",
    });

    budget.init("comp-b", 1.0);
    budget.recordDreamRun("comp-b", 1.0, 1);
    expect(budget.canDream("comp-b")).toEqual({ allowed: false, reason: "BUDGET_EXHAUSTED" });
  });

  it("typed tool calculateMilestoneSchedule computes exact minor units & UTC dates with 0 model calls", () => {
    const out = calculateMilestoneSchedule({
      totalMinor: "10000", // $100.00 split 33/33/34
      currency: "USD",
      startDateIso: "2026-12-01",
      milestones: [
        { label: "Deposit", percent: 33, offsetDays: 0 },
        { label: "Staging", percent: 33, offsetDays: 14 },
        { label: "Handover", percent: 34, offsetDays: 30 },
      ],
    });

    expect(out.modelCalls).toBe(0);
    expect(out.items.map((i) => i.amountMinor)).toEqual(["3300", "3300", "3400"]);
    expect(out.items.map((i) => i.dueDateIso)).toEqual(["2026-12-01", "2026-12-15", "2026-12-31"]);
    expect(out.totalCheckMinor).toBe("10000");

    // Indivisible remainder goes to final milestone + leap-year date check + invalid inputs
    const rem = calculateMilestoneSchedule({
      totalMinor: "10001",
      currency: "USD",
      startDateIso: "2024-02-28",
      milestones: [
        { label: "A", percent: 33, offsetDays: 1 },
        { label: "B", percent: 33, offsetDays: 2 },
        { label: "C", percent: 34, offsetDays: 3 },
      ],
    });
    expect(rem.items.map((i) => i.amountMinor)).toEqual(["3300", "3300", "3401"]);
    expect(rem.items[0]?.dueDateIso).toBe("2024-02-29");
    expect(rem.totalCheckMinor).toBe("10001");
    expect(() =>
      calculateMilestoneSchedule({ totalMinor: "-500", currency: "USD", startDateIso: "2026-12-01", milestones: [{ label: "A", percent: 100, offsetDays: 0 }] })
    ).toThrow("INVALID_TOTAL_MINOR");
    expect(() =>
      calculateMilestoneSchedule({ totalMinor: "1000", currency: "USD", startDateIso: "2026-12-01", milestones: [] })
    ).toThrow("EMPTY_MILESTONES");
  });
});

import { describe, expect, it } from "vitest";
import {
  buildWeeklyPipelineReport,
  draftWeeklyContent,
  formatWeeklyPipelineMarkdown,
  releaseApprovedContent,
} from "../../reports/pipeline-report.js";

describe("Step 48 — Scheduled GTM Content Pipeline & Weekly Pipeline Report", () => {
  it("blocks publishing any content draft without explicit founder approval", () => {
    const draft = draftWeeklyContent({
      draftId: "cnt-001",
      segment: "agency_2_10",
      audience: "buyer",
      title: "6 scope exclusions agencies miss in fixed-fee builds",
      bodyPreview: "Checklist grounded in draft KSoR rules (verify with external estimator).",
      unprovedClaimsFlagged: ["Time saved per proposal [UNPROVED]"],
    });
    expect(draft.approvedByFounder).toBe(false);
    expect(releaseApprovedContent([draft], "founder")).toEqual({
      ok: false,
      reason: "HUMAN_APPROVAL_REQUIRED",
    });

    const approved = { ...draft, approvedByFounder: true };
    expect(releaseApprovedContent([approved], "   ")).toEqual({
      ok: false,
      reason: "HUMAN_APPROVAL_REQUIRED",
    });
    expect(releaseApprovedContent([approved], "founder")).toEqual({
      ok: true,
      readyCount: 1,
      approvedBy: "founder",
    });
  });

  it("reports INSUFFICIENT_DATA honestly at 0 wins and blocks channels worse than Step 41 baseline", () => {
    const zeroReport = buildWeeklyPipelineReport({
      periodIso: "2026-12-30",
      deals: [],
      channelSpend: [
        { channel: "step41_direct_outbound", cashSpendUsd: 0, founderHours: 0, founderHourlyRateUsd: 15, customersWon: 0 },
      ],
      step41BaselineCacUsd: null,
    });
    expect(zeroReport.totalDeals).toBe(0);
    expect(zeroReport.syntheticDealsExcluded).toBe(0);
    expect(zeroReport.channels[0]).toEqual({
      channel: "step41_direct_outbound",
      totalCostUsd: 0,
      customersWon: 0,
      cacUsd: null,
      baselineStatus: "INSUFFICIENT_DATA",
    });
    expect(formatWeeklyPipelineMarkdown(zeroReport)).toContain("INSUFFICIENT_DATA");

    // Synthetic Q5 comparison ($350 beats $410 baseline; $1,900 is blocked as worse than baseline)
    // plus synthetic/test account filtering (org-scopebrim-sandbox, comp-reviewer-demo, isSynthetic).
    const liveSim = buildWeeklyPipelineReport({
      periodIso: "2027-02-01",
      deals: [
        { dealId: "D-01", segment: "agency_2_10", stage: "closed_won", channel: "step41_direct_outbound" },
        { dealId: "D-02", segment: "solo_web_dev", stage: "demo_sandbox", channel: "content_linkedin" },
        { dealId: "D-SBX", orgId: "org-scopebrim-sandbox", segment: "agency_2_10", stage: "closed_won", channel: "step41_direct_outbound" },
        { dealId: "D-DEMO", orgId: "comp-reviewer-demo", segment: "solo_web_dev", stage: "closed_won", channel: "step41_direct_outbound" },
        { dealId: "D-SYN", isSynthetic: true, segment: "midsize_agency_15_40", stage: "closed_won", channel: "step41_direct_outbound" },
      ],
      channelSpend: [
        { channel: "step41_direct_outbound", segment: "agency_2_10", cashSpendUsd: 50, founderHours: 20, founderHourlyRateUsd: 15, customersWon: 1 }, // $350
        { channel: "content_linkedin", segment: "midsize_agency_15_40", cashSpendUsd: 1000, founderHours: 60, founderHourlyRateUsd: 15, customersWon: 1 }, // $1,900
      ],
      step41BaselineCacUsd: 410,
    });
    expect(liveSim.totalDeals).toBe(2);
    expect(liveSim.syntheticDealsExcluded).toBe(3);
    expect(liveSim.bySegmentAndStage.agency_2_10.closed_won).toBe(1);
    expect(liveSim.bySegmentAndStage.solo_web_dev.demo_sandbox).toBe(1);
    expect(liveSim.bySegmentAndStage.midsize_agency_15_40.closed_won).toBe(0);
    expect(liveSim.channels[0]?.cacUsd).toBe(350);
    expect(liveSim.channels[0]?.segment).toBe("agency_2_10");
    expect(liveSim.channels[0]?.baselineStatus).toBe("BEATS_BASELINE");
    expect(liveSim.channels[1]?.cacUsd).toBe(1900);
    expect(liveSim.channels[1]?.segment).toBe("midsize_agency_15_40");
    expect(liveSim.channels[1]?.baselineStatus).toBe("BLOCKED_WORSE_THAN_BASELINE");
  });
});

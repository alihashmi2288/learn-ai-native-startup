import { describe, expect, it } from "vitest";
import {
  MAX_FOLLOW_UPS,
  draftScheduledOutreachBatch,
  releaseApprovedBatch,
} from "../../src/channels/outreach-schedule.js";

describe("Step 41 — Scheduled Outreach Safety & Caps", () => {
  it("enforces zero-PII lead IDs, max 2 follow-ups, and mandatory founder approval before release", () => {
    const { drafted, skipped } = draftScheduledOutreachBatch([
      { leadId: "LEAD-01", segment: "agency_2_10", experimentId: "EXP-01", followUpsSent: 0, status: "queued" },
      { leadId: "LEAD-02", segment: "agency_2_10", experimentId: "EXP-01", followUpsSent: 1, status: "contacted" },
      { leadId: "LEAD-03", segment: "agency_2_10", experimentId: "EXP-01", followUpsSent: MAX_FOLLOW_UPS, status: "contacted" },
      { leadId: "LEAD-04", segment: "agency_2_10", experimentId: "EXP-01", followUpsSent: 0, status: "replied" },
      { leadId: "LEAD-05", segment: "agency_2_10", experimentId: "EXP-02", suppressed: true, followUpsSent: 0, status: "queued", source: "public_agency_dir" },
      { leadId: "person@realcompany.com", segment: "solo_web_dev", experimentId: "EXP-01", followUpsSent: 0, status: "queued" },
    ]);

    expect(drafted).toHaveLength(2);
    expect(drafted.every((m) => !m.approvedByFounder)).toBe(true);
    expect(skipped.map((s) => s.reason)).toEqual([
      "MAX_FOLLOW_UPS_REACHED",
      "STATUS_REPLIED",
      "LEAD_SUPPRESSED_OPTED_OUT",
      "PII_NOT_ALLOWED_IN_TRACKER",
    ]);

    // Unapproved batch MUST be blocked
    expect(releaseApprovedBatch(drafted, "founder")).toEqual({
      ok: false,
      reason: "HUMAN_APPROVAL_REQUIRED",
    });

    // Explicitly approved batch releases cleanly
    const approved = drafted.map((m) => ({ ...m, approvedByFounder: true }));
    expect(releaseApprovedBatch(approved, "founder")).toEqual({
      ok: true,
      readyCount: 2,
      approvedBy: "founder",
    });
  });
});

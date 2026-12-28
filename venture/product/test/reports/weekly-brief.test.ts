import { describe, expect, it } from "vitest";
import { buildWeeklyMetricsBrief } from "../../reports/weekly-brief.js";

describe("Step 42 — Automated Weekly Metrics Brief", () => {
  it("picks the biggest mover, raises threshold alerts, and stays free of customer names", () => {
    const brief = buildWeeklyMetricsBrief(
      "2026-W52",
      [
        { label: "Accepted Proposals", current: 12, previous: 10, unit: "count" },
        {
          label: "Avg Cost per Job",
          current: 0.08,
          previous: 0.02,
          unit: "usd",
          thresholdAlert: { direction: "above", limit: 0.04, message: "Exceeds 2x baseline" },
        },
        { label: "Cross-Tenant Leaks", current: 0, previous: 0, unit: "count" },
        { label: "Synthetic Fixture Row", current: 999, previous: 0, unit: "count", isSynthetic: true },
      ],
      "2026-12-28T08:00:00Z"
    );

    expect(brief.biggestMover?.label).toBe("Avg Cost per Job");
    expect(brief.markdown).not.toContain("Synthetic Fixture Row");
    expect(brief.alerts).toHaveLength(1);
    expect(brief.alerts[0]).toContain("Exceeds 2x baseline");
    expect(brief.markdown).toContain("# ScopeBrim Weekly Brief — 2026-W52");
  });

  it("handles flat zero pre-launch baseline cleanly without NaN", () => {
    const brief = buildWeeklyMetricsBrief("2026-W52", [
      { label: "Paying Customers", current: 0, previous: 0, unit: "count" },
    ]);
    expect(brief.biggestMover).toBeNull();
    expect(brief.alerts).toHaveLength(0);
    expect(brief.markdown).not.toContain("NaN");
  });
});

import { describe, expect, it } from "vitest";
import { calculateDeterministicQuote } from "../../src/tools/registry.js";
import { calculateMilestoneSchedule } from "../../src/tools/milestone-schedule.js";
import { detectFixedFormats } from "../../src/privacy/filter.js";

interface ScopingEdgeCase {
  readonly id: string;
  readonly ksorRule: string;
  readonly whyGenericFails: string;
  readonly check: () => boolean;
}

/**
 * Step 45 — 20 Synthetic Scoping Edge Cases Mapping ScopeBrim's Moat.
 * (Aligned with ScopeBrim's 20 scoping rules in venture/ksor/; zero real client data.)
 */
const EDGE_CASES: readonly ScopingEdgeCase[] = [
  {
    id: "EC-01",
    ksorRule: "rule-01-mixed-currency",
    whyGenericFails: "Generic assistant sums USD and AED numerically into one bogus total.",
    check: () => {
      try {
        calculateDeterministicQuote({
          currency: "USD",
          lineItems: [
            { label: "UI", days: 2, dayRate: 500, currency: "USD" },
            { label: "QA", days: 1, dayRate: 1800, currency: "AED" },
          ],
        });
        return false;
      } catch (e) {
        return e instanceof Error && e.message === "MIXED_CURRENCY";
      }
    },
  },
  {
    id: "EC-02",
    ksorRule: "rule-02-discount-before-tax",
    whyGenericFails: "Applies VAT before subtracting discount, overcharging tax.",
    check: () => {
      const q = calculateDeterministicQuote({
        currency: "AED",
        lineItems: [{ label: "Build", days: 4, dayRate: 1000, currency: "AED" }],
        discountAmount: 500,
        taxRatePct: 5,
      });
      return q.taxableMinor === "350000" && q.taxMinor === "17500" && q.totalMinor === "367500";
    },
  },
  {
    id: "EC-03",
    ksorRule: "rule-03-zero-negative-days",
    whyGenericFails: "Allows negative days to silently reduce quote total.",
    check: () => {
      try {
        calculateDeterministicQuote({
          currency: "USD",
          lineItems: [{ label: "Bug", days: -2, dayRate: 500, currency: "USD" }],
        });
        return false;
      } catch (e) {
        return e instanceof Error && e.message === "INVALID_DAYS";
      }
    },
  },
  {
    id: "EC-04",
    ksorRule: "rule-04-discount-exceeds-subtotal",
    whyGenericFails: "Outputs a negative invoice total instead of rejecting invalid discount.",
    check: () => {
      try {
        calculateDeterministicQuote({
          currency: "USD",
          lineItems: [{ label: "Site", days: 1, dayRate: 500, currency: "USD" }],
          discountAmount: 600,
        });
        return false;
      } catch (e) {
        return e instanceof Error && e.message === "DISCOUNT_EXCEEDS_SUBTOTAL";
      }
    },
  },
  {
    id: "EC-05",
    ksorRule: "rule-05-invalid-tax-rate",
    whyGenericFails: "Accepts >100% or negative tax rate silently.",
    check: () => {
      try {
        calculateDeterministicQuote({
          currency: "USD",
          lineItems: [{ label: "Site", days: 1, dayRate: 500, currency: "USD" }],
          taxRatePct: 120,
        });
        return false;
      } catch (e) {
        return e instanceof Error && e.message === "INVALID_TAX_RATE";
      }
    },
  },
  {
    id: "EC-06",
    ksorRule: "rule-06-empty-line-items",
    whyGenericFails: "Quotes $0.00 silently for an empty scope.",
    check: () => {
      try {
        calculateDeterministicQuote({ currency: "USD", lineItems: [] });
        return false;
      } catch (e) {
        return e instanceof Error && e.message === "EMPTY_LINE_ITEMS";
      }
    },
  },
  {
    id: "EC-07",
    ksorRule: "rule-07-indivisible-milestone-penny",
    whyGenericFails: "Loses $0.01 when splitting $100.01 across 3 milestones.",
    check: () => {
      const m = calculateMilestoneSchedule({
        totalMinor: "10001",
        currency: "USD",
        startDateIso: "2026-12-01",
        milestones: [
          { label: "A", percent: 33, offsetDays: 0 },
          { label: "B", percent: 33, offsetDays: 14 },
          { label: "C", percent: 34, offsetDays: 30 },
        ],
      });
      return m.items[2]?.amountMinor === "3401" && m.totalCheckMinor === "10001";
    },
  },
  {
    id: "EC-08",
    ksorRule: "rule-08-leap-year-due-date",
    whyGenericFails: "Skips Feb 29 on leap years or drifts across timezones.",
    check: () => {
      const m = calculateMilestoneSchedule({
        totalMinor: "10000",
        currency: "USD",
        startDateIso: "2024-02-28",
        milestones: [{ label: "Kickoff", percent: 100, offsetDays: 1 }],
      });
      return m.items[0]?.dueDateIso === "2024-02-29";
    },
  },
  {
    id: "EC-09",
    ksorRule: "rule-09-milestone-percent-mismatch",
    whyGenericFails: "Drafts milestone tables summing to 90% or 110%.",
    check: () => {
      try {
        calculateMilestoneSchedule({
          totalMinor: "10000",
          currency: "USD",
          startDateIso: "2026-12-01",
          milestones: [{ label: "Deposit", percent: 90, offsetDays: 0 }],
        });
        return false;
      } catch (e) {
        return e instanceof Error && e.message === "PERCENTS_MUST_SUM_TO_100";
      }
    },
  },
  {
    id: "EC-10",
    ksorRule: "rule-10-fractional-day-precision",
    whyGenericFails: "Introduces floating-point drift on 0.25-day discovery line items.",
    check: () => {
      const q = calculateDeterministicQuote({
        currency: "USD",
        lineItems: [{ label: "Audit", days: 0.25, dayRate: 800, currency: "USD" }],
      });
      return q.totalMinor === "20000";
    },
  },
  {
    id: "EC-11",
    ksorRule: "rule-11-zero-tax-export-service",
    whyGenericFails: "Forces default local VAT on zero-rated export builds.",
    check: () => {
      const q = calculateDeterministicQuote({
        currency: "USD",
        lineItems: [{ label: "Export SaaS", days: 3, dayRate: 1000, currency: "USD" }],
        taxRatePct: 0,
      });
      return q.taxMinor === "0" && q.totalMinor === "300000";
    },
  },
  {
    id: "EC-12",
    ksorRule: "rule-12-fractional-percent-tax-rounding",
    whyGenericFails: "Truncates half-cent VAT instead of deterministic half-up minor-unit rounding.",
    check: () => {
      const q = calculateDeterministicQuote({
        currency: "USD",
        lineItems: [{ label: "Fix", days: 1, dayRate: 10.05, currency: "USD" }],
        taxRatePct: 10,
      });
      return q.taxMinor === "101" && q.totalMinor === "1106";
    },
  },
  {
    id: "EC-13",
    ksorRule: "rule-13-pkr-integer-minor-units",
    whyGenericFails: "Uses unsafe JS float math on large PKR quotes.",
    check: () => {
      const q = calculateDeterministicQuote({
        currency: "PKR",
        lineItems: [{ label: "E-commerce", days: 10, dayRate: 50000, currency: "PKR" }],
      });
      return q.totalMinor === "50000000";
    },
  },
  {
    id: "EC-14",
    ksorRule: "rule-14-negative-day-rate",
    whyGenericFails: "Treats negative day rate as a hidden discount bypassing approval.",
    check: () => {
      try {
        calculateDeterministicQuote({
          currency: "USD",
          lineItems: [{ label: "Bad", days: 2, dayRate: -100, currency: "USD" }],
        });
        return false;
      } catch (e) {
        return e instanceof Error && e.message === "INVALID_DAY_RATE";
      }
    },
  },
  {
    id: "EC-15",
    ksorRule: "rule-15-pii-email-in-brief",
    whyGenericFails: "Copies client emails straight into indexed search passages.",
    check: () => detectFixedFormats("Contact owner@client.example now").some((s) => s.label === "PRIVATE_EMAIL"),
  },
  {
    id: "EC-16",
    ksorRule: "rule-16-pii-secret-in-brief",
    whyGenericFails: "Embeds pasted client API tokens into vector memory.",
    check: () => detectFixedFormats(`Key ${["sk", "test", "1234567890abcdef"].join("_")}`).some((s) => s.label === "SECRET"),
  },
  {
    id: "EC-17",
    ksorRule: "rule-17-pii-account-number",
    whyGenericFails: "Stores bank/card patterns in unmasked proposal drafts.",
    check: () => detectFixedFormats("Wire to 0123-4567-8901").some((s) => s.label === "ACCOUNT_NUMBER"),
  },
  {
    id: "EC-18",
    ksorRule: "rule-18-negative-milestone-offset",
    whyGenericFails: "Generates milestone due dates before project kickoff.",
    check: () => {
      try {
        calculateMilestoneSchedule({
          totalMinor: "10000",
          currency: "USD",
          startDateIso: "2026-12-01",
          milestones: [{ label: "Backdated", percent: 100, offsetDays: -3 }],
        });
        return false;
      } catch (e) {
        return e instanceof Error && e.message === "INVALID_OFFSET_DAYS";
      }
    },
  },
  {
    id: "EC-19",
    ksorRule: "rule-19-nan-quote-input",
    whyGenericFails: "Serializes NaN into a broken client proposal PDF.",
    check: () => {
      try {
        calculateDeterministicQuote({
          currency: "USD",
          lineItems: [{ label: "NaN", days: Number.NaN, dayRate: 500, currency: "USD" }],
        });
        return false;
      } catch (e) {
        return e instanceof Error && e.message === "INVALID_DAYS";
      }
    },
  },
  {
    id: "EC-20",
    ksorRule: "rule-20-full-discount-zero-total",
    whyGenericFails: "Rejects legitimate 100% pro-bono pilot quote or divides by zero.",
    check: () => {
      const q = calculateDeterministicQuote({
        currency: "USD",
        lineItems: [{ label: "Pilot", days: 1, dayRate: 500, currency: "USD" }],
        discountAmount: 500,
        taxRatePct: 10,
      });
      return q.taxableMinor === "0" && q.taxMinor === "0" && q.totalMinor === "0";
    },
  },
];

describe("Step 45 — 20 Synthetic Edge-Case Suite (Moat Map)", () => {
  it("passes all 20 synthetic edge cases mapped to ScopeBrim KSoR rules", () => {
    expect(EDGE_CASES).toHaveLength(20);
    for (const ec of EDGE_CASES) {
      expect(ec.check(), `${ec.id} (${ec.ksorRule}): ${ec.whyGenericFails}`).toBe(true);
    }
  });
});

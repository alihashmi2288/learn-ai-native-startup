// Written BEFORE quote.ts exists — every test fails until quote.ts matches SPEC.md.
// Do NOT edit, skip, or delete any test when implementing quote.ts.
import { describe, expect, it } from "vitest";
import { calculateScopeQuote } from "./quote.ts";

describe("calculateScopeQuote (ScopePilot)", () => {
  it("1. computes a normal multi-milestone AED quote with no discount or tax", () => {
    const result = calculateScopeQuote({
      targetCurrency: "AED",
      milestones: [
        { id: "M-1", name: "Discovery & Sitemap", amount: 1500, currency: "AED", days: 3 },
        { id: "M-2", name: "UI & Product Catalog", amount: 4800, currency: "AED", days: 10 },
        { id: "M-3", name: "Cart, Checkout & QA", amount: 2500, currency: "AED", days: 7 },
      ],
    });

    expect(result).toEqual({
      ok: true,
      currency: "AED",
      totalDays: 20,
      subtotal: 8800,
      discountApplied: 0,
      taxableAmount: 8800,
      taxAmount: 0,
      total: 8800,
      milestoneCount: 3,
    });
  });

  it("2. applies discount before tax", () => {
    const result = calculateScopeQuote({
      targetCurrency: "USD",
      milestones: [{ id: "M-1", name: "Core MVP", amount: 1000, currency: "USD", days: 10 }],
      discountAmount: 100,
      taxRatePercent: 10,
    });

    expect(result).toEqual({
      ok: true,
      currency: "USD",
      totalDays: 10,
      subtotal: 1000,
      discountApplied: 100,
      taxableAmount: 900,
      taxAmount: 90,
      total: 990,
      milestoneCount: 1,
    });
  });

  it("3. rejects an empty milestones list", () => {
    const result = calculateScopeQuote({
      targetCurrency: "USD",
      milestones: [],
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("EMPTY_MILESTONES");
    }
  });

  it("4. rejects duplicate milestone IDs", () => {
    const result = calculateScopeQuote({
      targetCurrency: "USD",
      milestones: [
        { id: "M-1", name: "Design", amount: 400, currency: "USD", days: 3 },
        { id: "M-1", name: "Build", amount: 600, currency: "USD", days: 5 },
      ],
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("DUPLICATE_MILESTONE_ID");
    }
  });

  it("5. refuses to mix currencies (USD inside an AED quote)", () => {
    const result = calculateScopeQuote({
      targetCurrency: "AED",
      milestones: [
        { id: "M-1", name: "Discovery", amount: 1500, currency: "AED", days: 3 },
        { id: "M-2", name: "Build", amount: 1200, currency: "USD", days: 10 },
      ],
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("CURRENCY_MISMATCH");
    }
  });

  it("6. rejects zero or negative milestone amounts", () => {
    const zeroResult = calculateScopeQuote({
      targetCurrency: "PKR",
      milestones: [{ id: "M-1", name: "Setup", amount: 0, currency: "PKR", days: 1 }],
    });
    const negResult = calculateScopeQuote({
      targetCurrency: "PKR",
      milestones: [{ id: "M-1", name: "Refund?", amount: -500, currency: "PKR", days: 1 }],
    });

    expect(zeroResult.ok).toBe(false);
    if (!zeroResult.ok) expect(zeroResult.error).toBe("INVALID_AMOUNT");
    expect(negResult.ok).toBe(false);
    if (!negResult.ok) expect(negResult.error).toBe("INVALID_AMOUNT");
  });

  it("7. rejects a discount larger than the subtotal", () => {
    const result = calculateScopeQuote({
      targetCurrency: "USD",
      milestones: [{ id: "M-1", name: "Landing Page", amount: 500, currency: "USD", days: 4 }],
      discountAmount: 600,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("INVALID_DISCOUNT");
    }
  });

  it("8. rounds decimals cleanly to 2 places on fractional taxes", () => {
    const pkr = calculateScopeQuote({
      targetCurrency: "PKR",
      milestones: [
        { id: "M-1", name: "Part 1", amount: 333.33, currency: "PKR", days: 2 },
        { id: "M-2", name: "Part 2", amount: 333.33, currency: "PKR", days: 2 },
        { id: "M-3", name: "Part 3", amount: 333.34, currency: "PKR", days: 2 },
      ],
      taxRatePercent: 7.5,
    });
    expect(pkr).toEqual({
      ok: true,
      currency: "PKR",
      totalDays: 6,
      subtotal: 1000,
      discountApplied: 0,
      taxableAmount: 1000,
      taxAmount: 75,
      total: 1075,
      milestoneCount: 3,
    });

    const odd = calculateScopeQuote({
      targetCurrency: "USD",
      milestones: [{ id: "M-1", name: "Audit", amount: 199.99, currency: "USD", days: 2 }],
      taxRatePercent: 5,
    });
    expect(odd).toEqual({
      ok: true,
      currency: "USD",
      totalDays: 2,
      subtotal: 199.99,
      discountApplied: 0,
      taxableAmount: 199.99,
      taxAmount: 10,
      total: 209.99,
      milestoneCount: 1,
    });
  });
});

// Deterministic, exact-money quote calculator for ScopePilot.
// Implemented strictly against SPEC.md without modifying quote.test.ts.

export type Currency = "USD" | "AED" | "PKR";

export type MilestoneInput = {
  id: string;
  name: string;
  amount: number;
  currency: Currency;
  days: number;
};

export type QuoteInput = {
  targetCurrency: Currency;
  milestones: MilestoneInput[];
  discountAmount?: number;
  taxRatePercent?: number;
};

export type QuoteErrorCode =
  | "EMPTY_MILESTONES"
  | "DUPLICATE_MILESTONE_ID"
  | "CURRENCY_MISMATCH"
  | "INVALID_AMOUNT"
  | "INVALID_DAYS"
  | "INVALID_DISCOUNT"
  | "INVALID_TAX_RATE";

export type QuoteResult =
  | {
      ok: true;
      currency: Currency;
      totalDays: number;
      subtotal: number;
      discountApplied: number;
      taxableAmount: number;
      taxAmount: number;
      total: number;
      milestoneCount: number;
    }
  | {
      ok: false;
      error: QuoteErrorCode;
      message: string;
    };

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateScopeQuote(input: QuoteInput): QuoteResult {
  if (input.milestones.length === 0) {
    return {
      ok: false,
      error: "EMPTY_MILESTONES",
      message: "At least one milestone is required to calculate a quote.",
    };
  }

  const seenIds = new Set<string>();
  let rawSubtotal = 0;
  let totalDays = 0;

  for (const milestone of input.milestones) {
    if (seenIds.has(milestone.id)) {
      return {
        ok: false,
        error: "DUPLICATE_MILESTONE_ID",
        message: `Duplicate milestone id: "${milestone.id}".`,
      };
    }
    seenIds.add(milestone.id);

    if (milestone.currency !== input.targetCurrency) {
      return {
        ok: false,
        error: "CURRENCY_MISMATCH",
        message: `Milestone "${milestone.id}" uses ${milestone.currency}, expected ${input.targetCurrency}.`,
      };
    }

    if (!Number.isFinite(milestone.amount) || milestone.amount <= 0) {
      return {
        ok: false,
        error: "INVALID_AMOUNT",
        message: `Milestone "${milestone.id}" must have a finite positive amount.`,
      };
    }

    if (!Number.isInteger(milestone.days) || milestone.days <= 0) {
      return {
        ok: false,
        error: "INVALID_DAYS",
        message: `Milestone "${milestone.id}" must have a positive integer number of days.`,
      };
    }

    rawSubtotal += milestone.amount;
    totalDays += milestone.days;
  }

  const subtotal = round2(rawSubtotal);
  const discount = input.discountAmount ?? 0;

  if (!Number.isFinite(discount) || discount < 0 || discount > subtotal) {
    return {
      ok: false,
      error: "INVALID_DISCOUNT",
      message: "Discount must be a finite number between 0 and the subtotal.",
    };
  }

  const taxRate = input.taxRatePercent ?? 0;

  if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
    return {
      ok: false,
      error: "INVALID_TAX_RATE",
      message: "Tax rate percent must be a finite number between 0 and 100.",
    };
  }

  const discountApplied = round2(discount);
  const taxableAmount = round2(subtotal - discountApplied);
  const taxAmount = round2(taxableAmount * (taxRate / 100));
  const total = round2(taxableAmount + taxAmount);

  return {
    ok: true,
    currency: input.targetCurrency,
    totalDays,
    subtotal,
    discountApplied,
    taxableAmount,
    taxAmount,
    total,
    milestoneCount: input.milestones.length,
  };
}

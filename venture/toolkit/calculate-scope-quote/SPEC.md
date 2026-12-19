# SPEC: `calculateScopeQuote`

One small, real function for **ScopePilot** (AI Proposal & Scope Builder): given a quote's target currency, optional discount, optional tax percentage, and a list of project milestones, return a deterministic, exact-money quote summary — or return a structured error when the input breaks a rule.

## Signature

```ts
export type Currency = "USD" | "AED" | "PKR";

export type MilestoneInput = {
  id: string;
  name: string;
  amount: number;     // positive finite number in the milestone's currency
  currency: Currency;
  days: number;       // positive integer
};

export type QuoteInput = {
  targetCurrency: Currency;
  milestones: MilestoneInput[];
  discountAmount?: number; // optional non-negative amount in targetCurrency
  taxRatePercent?: number; // optional 0..100
};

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
      error:
        | "EMPTY_MILESTONES"
        | "DUPLICATE_MILESTONE_ID"
        | "CURRENCY_MISMATCH"
        | "INVALID_AMOUNT"
        | "INVALID_DAYS"
        | "INVALID_DISCOUNT"
        | "INVALID_TAX_RATE";
      message: string;
    };

export function calculateScopeQuote(input: QuoteInput): QuoteResult;
```

## Rules

1. **Money rounding:** Every money output (`subtotal`, `discountApplied`, `taxableAmount`, `taxAmount`, `total`) is rounded to **2 decimal places** (`Math.round(n * 100) / 100`).
2. **Non-empty list:** `milestones` must have at least 1 item (`EMPTY_MILESTONES`).
3. **Unique milestone IDs:** Every `milestone.id` must be unique (`DUPLICATE_MILESTONE_ID`).
4. **No silent currency mixing:** Every milestone's `currency` must equal `targetCurrency` (`CURRENCY_MISMATCH`). Never sum USD and AED together.
5. **Valid amounts & days:** Each `milestone.amount` must be finite and `> 0` (`INVALID_AMOUNT`); each `milestone.days` must be a positive integer (`INVALID_DAYS`).
6. **Discount rules:** `discountAmount` defaults to `0`. It must be finite, `>= 0`, and `<= subtotal` (`INVALID_DISCOUNT`). It is subtracted **before** tax.
7. **Tax rules:** `taxRatePercent` defaults to `0`. It must be finite, `>= 0`, and `<= 100` (`INVALID_TAX_RATE`). Applied to `taxableAmount = subtotal - discountApplied`.

## Cases (8 total — normal + awkward)

1. **Normal multi-milestone AED quote (no discount, no tax):** 3 AED milestones (1500 + 4800 + 2500 = 8800 AED, 20 days) → `total: 8800`.
2. **Discount + tax applied in order:** USD subtotal 1000, discount 100, tax 10% → `taxableAmount: 900`, `taxAmount: 90`, `total: 990`.
3. **Awkward — empty milestones list:** `[]` → `{ ok: false, error: "EMPTY_MILESTONES" }`.
4. **Awkward — duplicate milestone ID:** two milestones share `"M-1"` → `{ ok: false, error: "DUPLICATE_MILESTONE_ID" }`.
5. **Awkward — mixed currencies (USD + AED):** target `AED` with one `USD` milestone → `{ ok: false, error: "CURRENCY_MISMATCH" }`.
6. **Awkward — zero or negative milestone amount:** milestone amount `0` or `-500` → `{ ok: false, error: "INVALID_AMOUNT" }`.
7. **Awkward — discount greater than subtotal:** subtotal 500, discount 600 → `{ ok: false, error: "INVALID_DISCOUNT" }`.
8. **Awkward — decimal rounding & fractional tax:** PKR milestones `333.33 + 333.33 + 333.34 = 1000`, tax `7.5%` → `taxAmount: 75`, `total: 1075`; and `199.99` with `5%` tax → `taxAmount: 10`, `total: 209.99`.

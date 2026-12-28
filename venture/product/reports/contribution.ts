/**
 * Step 36 — Monthly Contribution Statement, Bill Reconciliation,
 * Price Floors & Acquisition Metrics (CAC / LTV / Payback).
 *
 * Output is aggregated by anonymized `companyId` / `workerId` —
 * ZERO customer names or personal details ever appear in reports.
 */

export interface ContributionUsageRow {
  readonly companyId: string; // anonymized org ID only
  readonly workerId: string;
  readonly revenueUsd: number;
  readonly modelCostUsd: number;
  readonly runtimeCostUsd: number;
  readonly privacyContainerCostUsd: number; // Step 31 own-infra Container line
  readonly reviewMinutes: number;
  readonly reviewerHourlyCostUsd: number;
}

export interface ContributionSummary {
  readonly key: string;
  readonly jobsCount: number;
  readonly revenueUsd: number;
  readonly modelCostUsd: number;
  readonly runtimeCostUsd: number;
  readonly privacyContainerCostUsd: number;
  readonly reviewCostUsd: number;
  readonly totalDirectCostUsd: number;
  readonly contributionIUsd: number;
  readonly allocatedPlatformCostUsd: number;
  readonly contributionIIUsd: number;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function aggregateBy(
  rows: readonly ContributionUsageRow[],
  keyFn: (r: ContributionUsageRow) => string,
  platformPoolUsd: number
): ContributionSummary[] {
  const buckets = new Map<string, ContributionUsageRow[]>();
  for (const r of rows) {
    const k = keyFn(r);
    const list = buckets.get(k) ?? [];
    list.push(r);
    buckets.set(k, list);
  }

  const totalJobs = rows.length;
  const out: ContributionSummary[] = [];

  for (const [key, list] of buckets.entries()) {
    let rev = 0;
    let model = 0;
    let runtime = 0;
    let privacyContainer = 0;
    let review = 0;

    for (const r of list) {
      rev += r.revenueUsd;
      model += r.modelCostUsd;
      runtime += r.runtimeCostUsd;
      privacyContainer += r.privacyContainerCostUsd;
      review += (r.reviewMinutes / 60) * r.reviewerHourlyCostUsd;
    }

    const direct = model + runtime + privacyContainer + review;
    const c1 = rev - direct;
    const platformShare = totalJobs > 0 ? platformPoolUsd * (list.length / totalJobs) : 0;
    const c2 = c1 - platformShare;

    out.push({
      key,
      jobsCount: list.length,
      revenueUsd: round2(rev),
      modelCostUsd: round2(model),
      runtimeCostUsd: round2(runtime),
      privacyContainerCostUsd: round2(privacyContainer),
      reviewCostUsd: round2(review),
      totalDirectCostUsd: round2(direct),
      contributionIUsd: round2(c1),
      allocatedPlatformCostUsd: round2(platformShare),
      contributionIIUsd: round2(c2),
    });
  }

  return out;
}

export function buildContributionStatement(
  rows: readonly ContributionUsageRow[],
  platformPoolUsd: number
): {
  readonly byCustomer: readonly ContributionSummary[];
  readonly byWorker: readonly ContributionSummary[];
  readonly totals: ContributionSummary;
} {
  return {
    byCustomer: aggregateBy(rows, (r) => r.companyId, platformPoolUsd),
    byWorker: aggregateBy(rows, (r) => r.workerId, platformPoolUsd),
    totals: aggregateBy(rows, () => "ALL", platformPoolUsd)[0] ?? {
      key: "ALL",
      jobsCount: 0,
      revenueUsd: 0,
      modelCostUsd: 0,
      runtimeCostUsd: 0,
      privacyContainerCostUsd: 0,
      reviewCostUsd: 0,
      totalDirectCostUsd: 0,
      contributionIUsd: 0,
      allocatedPlatformCostUsd: round2(platformPoolUsd),
      contributionIIUsd: round2(-platformPoolUsd),
    },
  };
}

export interface ProviderBillLine {
  readonly provider: "cloudflare" | "neon" | "model_provider";
  readonly statementUsd: number;
  readonly actualBillUsd: number;
}

export interface ReconciliationResult {
  readonly provider: ProviderBillLine["provider"];
  readonly statementUsd: number;
  readonly actualBillUsd: number;
  readonly diffUsd: number;
  readonly variancePct: number;
  readonly status: "WITHIN_5PCT" | "EXPLAIN_VARIANCE";
}

export function reconcileWithBills(lines: readonly ProviderBillLine[]): ReconciliationResult[] {
  return lines.map((l) => {
    const diff = l.actualBillUsd - l.statementUsd;
    const base = Math.max(Math.abs(l.actualBillUsd), Math.abs(l.statementUsd));
    const variancePct = base === 0 ? 0 : round2((Math.abs(diff) / base) * 100);
    return {
      provider: l.provider,
      statementUsd: round2(l.statementUsd),
      actualBillUsd: round2(l.actualBillUsd),
      diffUsd: round2(diff),
      variancePct,
      status: variancePct > 5 ? "EXPLAIN_VARIANCE" : "WITHIN_5PCT",
    };
  });
}

/** Price floor formula: directCost / (1 - targetMarginPct / 100). */
export function calculatePriceFloor(directCostPerJobUsd: number, targetMarginPct: number): number {
  if (targetMarginPct <= 0 || targetMarginPct >= 100) {
    throw new Error("INVALID_TARGET_MARGIN");
  }
  return round2(directCostPerJobUsd / (1 - targetMarginPct / 100));
}

export interface AcquisitionMetricsInput {
  readonly outreachSpendUsd: number;
  readonly customersWon: number;
  readonly monthlyContributionPerCustomerUsd: number;
  readonly expectedMonthsRetained: number;
}

export interface AcquisitionMetricsOutput {
  readonly cacUsd: number | null;
  readonly ltvUsd: number;
  readonly paybackMonths: number | null;
  readonly sampleWarning: string;
}

/** Calculates CAC, LTV (from contribution, NOT revenue), and payback months. */
export function calculateAcquisitionMetrics(input: AcquisitionMetricsInput): AcquisitionMetricsOutput {
  const ltvUsd = round2(input.monthlyContributionPerCustomerUsd * input.expectedMonthsRetained);
  if (input.customersWon <= 0) {
    return {
      cacUsd: null,
      ltvUsd,
      paybackMonths: null,
      sampleWarning: "INSUFFICIENT_DATA (0 customers won — formula ready, live values pending)",
    };
  }
  const cacUsd = round2(input.outreachSpendUsd / input.customersWon);
  const paybackMonths =
    input.monthlyContributionPerCustomerUsd > 0
      ? round2(cacUsd / input.monthlyContributionPerCustomerUsd)
      : null;

  return {
    cacUsd,
    ltvUsd,
    paybackMonths,
    sampleWarning:
      input.customersWon < 10
        ? `SMALL_SAMPLE (n=${input.customersWon} customers; treat ratios as directional only)`
        : `MEASURED (n=${input.customersWon} customers)`,
  };
}

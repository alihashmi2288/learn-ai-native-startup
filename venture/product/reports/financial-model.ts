/**
 * Step 49 — Twelve-Month Financial Model, Build-vs-Rent & Cap-Table Dilution Engine
 *
 * Every parameter carries an explicit provenance label (`MEASURED` | `ASSUMED`).
 * Pre-launch reality: ScopeBrim has 0 paying customers & $0 billed spend today;
 * all growth, retention, FX, and valuation inputs below are clearly labelled `ASSUMED`.
 */

export type AssumptionLabel = "MEASURED" | "ASSUMED";

export interface LabelledNumber {
  readonly value: number;
  readonly label: AssumptionLabel;
  readonly note: string;
}

export interface MonthlyProjectionRow {
  readonly month: number; // 1..12
  readonly activeCustomers: number;
  readonly servicesRevenueUsd: number;
  readonly recurringRevenueUsd: number;
  readonly trainingRevenueUsd: number;
  readonly totalRevenueUsd: number;
  readonly directCostsUsd: number;
  readonly contributionUsd: number;
  readonly fixedCostsUsd: number;
  readonly netCashFlowUsd: number;
  readonly endingCashUsd: number;
  readonly breakEvenReached: boolean;
}

export interface ScenarioInput {
  readonly name: "slow" | "expected" | "fast";
  readonly startingCashUsd: LabelledNumber;
  readonly startingCustomers: LabelledNumber;
  readonly netNewCustomersPerMonth: readonly number[]; // length 12
  readonly monthlyRecurringPerCustomerUsd: LabelledNumber; // e.g. $89 Agency Team or blended ARPU
  readonly directCostPerCustomerUsd: LabelledNumber; // model + runtime + FX/fee buffer (self-serve)
  readonly servicesRevenueByMonthUsd: readonly number[]; // length 12 (pays soonest)
  readonly trainingRevenueByMonthUsd: readonly number[]; // length 12 (follows deployments)
  readonly fixedCostsMonthlyUsd: LabelledNumber; // hosting + tools + founder draw + expert review retainer
  readonly marketplaceFeeSharePct?: number; // Step 49 Q6: track platform fee share explicitly (0..1)
}

export interface ScenarioResult {
  readonly name: ScenarioInput["name"];
  readonly months: readonly MonthlyProjectionRow[];
  readonly breakEvenMonth: number | null;
  readonly endingCashMonth12Usd: number;
  readonly minCashUsd: number;
  readonly runwayMonthsFromPeakBurn: number | null;
}

export interface BuildVsRentInput {
  readonly monthlyJobs: number;
  readonly buildFixedMonthlyUsd: number; // infra + founder ops time valued honestly
  readonly buildVarPerJobUsd: number;
  readonly rentBaseMonthlyUsd: number;
  readonly rentVarPerJobUsd: number;
}

export interface BuildVsRentResult {
  readonly buildTotalMonthlyUsd: number;
  readonly rentTotalMonthlyUsd: number;
  readonly winner: "BUILD" | "RENT" | "TIE";
  readonly crossoverJobsPerMonth: number | null;
}

export interface FundingRoundInput {
  readonly roundName: string;
  readonly preMoneyUsd: number;
  readonly amountRaisedUsd: number;
  /** Option pool fraction created post-money inside the round (e.g. 0.10 for 10%). */
  readonly optionPoolPostMoneyPct: number;
}

export interface CapTableSnapshot {
  readonly label: string;
  readonly postMoneyUsd: number;
  readonly foundersPct: number;
  readonly optionPoolPct: number;
  readonly investorsPct: number;
  readonly totalPct: number; // always ~100%
}

function round2(n: number): number {
  return Number(n.toFixed(2));
}

/** Exact break-even volume: `ceil(fixed / unitContribution)`, or `null` when contribution <= 0. */
export function calculateBreakEvenUnits(
  fixedCostsMonthlyUsd: number,
  contributionPerUnitUsd: number
): number | null {
  if (contributionPerUnitUsd <= 0) return null;
  if (fixedCostsMonthlyUsd <= 0) return 0;
  return Math.ceil(fixedCostsMonthlyUsd / contributionPerUnitUsd);
}

/** Runway in months (`cash / monthlyLoss`), or `null` if cash-flow positive/break-even. */
export function calculateRunwayMonths(
  startingCashUsd: number,
  monthlyNetLossUsd: number
): number | null {
  if (monthlyNetLossUsd <= 0) return null;
  return round2(startingCashUsd / monthlyNetLossUsd);
}

/**
 * Step 49 Q3 / Book 37.7 — Build vs. Rent decided strictly by total monthly cost
 * (INCLUDING ops/running costs, never server bills alone!).
 */
export function compareBuildVsRent(input: BuildVsRentInput): BuildVsRentResult {
  const buildTotalMonthlyUsd = round2(input.buildFixedMonthlyUsd + input.monthlyJobs * input.buildVarPerJobUsd);
  const rentTotalMonthlyUsd = round2(input.rentBaseMonthlyUsd + input.monthlyJobs * input.rentVarPerJobUsd);
  const winner =
    buildTotalMonthlyUsd < rentTotalMonthlyUsd
      ? "BUILD"
      : rentTotalMonthlyUsd < buildTotalMonthlyUsd
        ? "RENT"
        : "TIE";

  const varSavings = input.rentVarPerJobUsd - input.buildVarPerJobUsd;
  const fixedDiff = input.buildFixedMonthlyUsd - input.rentBaseMonthlyUsd;
  const crossoverJobsPerMonth =
    varSavings > 0 && fixedDiff > 0
      ? Math.ceil(fixedDiff / varSavings)
      : varSavings > 0 && fixedDiff <= 0
        ? 0
        : null;

  return { buildTotalMonthlyUsd, rentTotalMonthlyUsd, winner, crossoverJobsPerMonth };
}

/**
 * Runs a 12-month cash, revenue, contribution, break-even, and runway projection.
 */
export function runTwelveMonthModel(input: ScenarioInput): ScenarioResult {
  const feePct = input.marketplaceFeeSharePct ?? 0;
  let cash = input.startingCashUsd.value;
  let customers = input.startingCustomers.value;
  let breakEvenMonth: number | null = null;
  let minCash = cash;
  let maxBurn = 0;

  const months: MonthlyProjectionRow[] = [];

  for (let i = 0; i < 12; i++) {
    const newCust = input.netNewCustomersPerMonth[i] ?? 0;
    customers = Math.max(0, customers + newCust);

    const services = round2(input.servicesRevenueByMonthUsd[i] ?? 0);
    const recurring = round2(customers * input.monthlyRecurringPerCustomerUsd.value);
    const training = round2(input.trainingRevenueByMonthUsd[i] ?? 0);
    const totalRev = round2(services + recurring + training);

    const feeCost = round2(totalRev * feePct);
    const directCosts = round2(customers * input.directCostPerCustomerUsd.value + feeCost);
    const contribution = round2(totalRev - directCosts);
    const fixedCosts = round2(input.fixedCostsMonthlyUsd.value);
    const netCashFlow = round2(contribution - fixedCosts);

    cash = round2(cash + netCashFlow);
    if (cash < minCash) minCash = cash;
    if (netCashFlow < 0 && Math.abs(netCashFlow) > maxBurn) {
      maxBurn = Math.abs(netCashFlow);
    }

    const breakEvenReached = contribution >= fixedCosts;
    if (breakEvenReached && breakEvenMonth === null) {
      breakEvenMonth = i + 1;
    }

    months.push(
      Object.freeze({
        month: i + 1,
        activeCustomers: customers,
        servicesRevenueUsd: services,
        recurringRevenueUsd: recurring,
        trainingRevenueUsd: training,
        totalRevenueUsd: totalRev,
        directCostsUsd: directCosts,
        contributionUsd: contribution,
        fixedCostsUsd: fixedCosts,
        netCashFlowUsd: netCashFlow,
        endingCashUsd: cash,
        breakEvenReached,
      })
    );
  }

  return Object.freeze({
    name: input.name,
    months: Object.freeze(months),
    breakEvenMonth,
    endingCashMonth12Usd: cash,
    minCashUsd: minCash,
    runwayMonthsFromPeakBurn: calculateRunwayMonths(input.startingCashUsd.value, maxBurn),
  });
}

/**
 * Multi-round dilution calculator (supports pre-money valuation, amount raised,
 * and post-money option pool). Each round dilutes ALL prior holders proportionally.
 */
export function calculateMultiRoundDilution(
  rounds: readonly FundingRoundInput[]
): readonly CapTableSnapshot[] {
  let founders = 100;
  let optionPool = 0;
  let investors = 0;

  const snapshots: CapTableSnapshot[] = [
    Object.freeze({
      label: "Before Round 1",
      postMoneyUsd: 0,
      foundersPct: 100,
      optionPoolPct: 0,
      investorsPct: 0,
      totalPct: 100,
    }),
  ];

  for (const round of rounds) {
    const postMoney = round.preMoneyUsd + round.amountRaisedUsd;
    const newInvestorPct = postMoney > 0 ? (round.amountRaisedUsd / postMoney) * 100 : 0;
    const poolTopUpPct = Math.max(0, round.optionPoolPostMoneyPct * 100);
    const keepFactor = Math.max(0, 1 - (newInvestorPct + poolTopUpPct) / 100);

    founders = founders * keepFactor;
    optionPool = optionPool * keepFactor + poolTopUpPct;
    investors = investors * keepFactor + newInvestorPct;

    snapshots.push(
      Object.freeze({
        label: `After ${round.roundName}`,
        postMoneyUsd: round2(postMoney),
        foundersPct: round2(founders),
        optionPoolPct: round2(optionPool),
        investorsPct: round2(investors),
        totalPct: round2(founders + optionPool + investors),
      })
    );
  }

  return Object.freeze(snapshots);
}

/**
 * Three honest pre-launch ScopeBrim scenarios (`$20/mo` solo vs. `$89/mo` team blended ~$50 ARPU).
 * Zero fabricated actuals — every single growth input is labelled `ASSUMED`.
 */
export const DEFAULT_SCOPEBRIM_SCENARIOS: readonly ScenarioInput[] = Object.freeze([
  {
    name: "slow",
    startingCashUsd: { value: 240, label: "ASSUMED", note: "12 × $20/mo founder bootstrap budget cap" },
    startingCustomers: { value: 0, label: "MEASURED", note: "0 paying customers today" },
    netNewCustomersPerMonth: [0, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1], // 6 by M12
    monthlyRecurringPerCustomerUsd: { value: 50, label: "ASSUMED", note: "Blended Solo ($20) & Team ($89) ARPU" },
    directCostPerCustomerUsd: { value: 2.5, label: "ASSUMED", note: "Model + CF runtime + FX/fee buffer (self-serve)" },
    servicesRevenueByMonthUsd: [0, 200, 200, 200, 0, 0, 0, 0, 0, 0, 0, 0], // early setup/teardown packs
    trainingRevenueByMonthUsd: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    fixedCostsMonthlyUsd: { value: 20, label: "ASSUMED", note: "Lean solo infra cap (excludes founder salary)" },
  },
  {
    name: "expected",
    startingCashUsd: { value: 240, label: "ASSUMED", note: "12 × $20/mo founder bootstrap budget cap" },
    startingCustomers: { value: 0, label: "MEASURED", note: "0 paying customers today" },
    netNewCustomersPerMonth: [0, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3], // 24 by M12
    monthlyRecurringPerCustomerUsd: { value: 55, label: "ASSUMED", note: "Weighted toward Agency Team ($89)" },
    directCostPerCustomerUsd: { value: 3.0, label: "ASSUMED", note: "Paid-tier AI + runtime + cross-border FX buffer" },
    servicesRevenueByMonthUsd: [0, 300, 300, 300, 300, 300, 0, 0, 0, 0, 0, 0],
    trainingRevenueByMonthUsd: [0, 0, 0, 0, 0, 0, 0, 0, 250, 250, 250, 250],
    fixedCostsMonthlyUsd: { value: 45, label: "ASSUMED", note: "Workers Paid ($5) + Container + domain + tools" },
  },
  {
    name: "fast",
    startingCashUsd: { value: 240, label: "ASSUMED", note: "12 × $20/mo founder bootstrap budget cap" },
    startingCustomers: { value: 0, label: "MEASURED", note: "0 paying customers today" },
    netNewCustomersPerMonth: [1, 2, 2, 3, 4, 4, 5, 5, 6, 6, 6, 6], // 50 by M12
    monthlyRecurringPerCustomerUsd: { value: 65, label: "ASSUMED", note: "Strong Agency Team ($89) mix" },
    directCostPerCustomerUsd: { value: 3.5, label: "ASSUMED", note: "Paid-tier AI + Container + FX/payment fees" },
    servicesRevenueByMonthUsd: [200, 400, 400, 400, 400, 400, 200, 200, 0, 0, 0, 0],
    trainingRevenueByMonthUsd: [0, 0, 0, 0, 0, 300, 300, 500, 500, 500, 500, 500],
    fixedCostsMonthlyUsd: { value: 120, label: "ASSUMED", note: "Paid infra + Neon Pro + accounting/tax tool buffer" },
  },
]);

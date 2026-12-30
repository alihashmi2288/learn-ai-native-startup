import type { Currency } from "../dsor/types.js";

/**
 * Step 44 — Zero-Model Typed Tool: `calculateMilestoneSchedule`.
 * Replaces repeated LLM milestone-split & date arithmetic with exact integer
 * minor-unit math and UTC calendar math (`modelCalls: 0`).
 */

export interface MilestoneSpec {
  readonly label: string;
  readonly percent: number;
  readonly offsetDays: number;
}

export interface MilestoneScheduleInput {
  readonly totalMinor: string;
  readonly currency: Currency;
  readonly startDateIso: string; // YYYY-MM-DD
  readonly milestones: readonly MilestoneSpec[];
}

export interface MilestoneScheduleItem {
  readonly label: string;
  readonly percent: number;
  readonly amountMinor: string;
  readonly dueDateIso: string;
}

export interface MilestoneScheduleOutput {
  readonly currency: Currency;
  readonly items: readonly MilestoneScheduleItem[];
  readonly totalCheckMinor: string;
  readonly modelCalls: 0;
}

function addUtcDays(dateIso: string, days: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
    throw new Error("INVALID_START_DATE");
  }
  const [y, m, d] = dateIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d!));
  if (Number.isNaN(dt.getTime())) throw new Error("INVALID_START_DATE");
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function calculateMilestoneSchedule(input: MilestoneScheduleInput): MilestoneScheduleOutput {
  if (!input.milestones.length) throw new Error("EMPTY_MILESTONES");
  if (!/^\d+$/.test(input.totalMinor)) throw new Error("INVALID_TOTAL_MINOR");

  const pctSum = input.milestones.reduce((acc, m) => acc + m.percent, 0);
  if (pctSum !== 100) throw new Error("PERCENTS_MUST_SUM_TO_100");

  const total = BigInt(input.totalMinor);
  let allocated = 0n;
  const items: MilestoneScheduleItem[] = [];

  for (let i = 0; i < input.milestones.length; i++) {
    const m = input.milestones[i]!;
    if (!Number.isInteger(m.offsetDays) || m.offsetDays < 0) throw new Error("INVALID_OFFSET_DAYS");

    const isLast = i === input.milestones.length - 1;
    const share = isLast ? total - allocated : (total * BigInt(m.percent)) / 100n;
    allocated += share;

    items.push({
      label: m.label,
      percent: m.percent,
      amountMinor: share.toString(),
      dueDateIso: addUtcDays(input.startDateIso, m.offsetDays),
    });
  }

  return {
    currency: input.currency,
    items,
    totalCheckMinor: allocated.toString(),
    modelCalls: 0,
  };
}

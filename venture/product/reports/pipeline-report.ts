/**
 * Step 48 — Scheduled GTM Content Pipeline & Weekly Pipeline Report
 *
 * Extends Step 41's human-approved outreach model (`outreach-schedule.ts`):
 *   - Every weekly content draft starts `approvedByFounder: false` and CANNOT publish
 *     without explicit human approval (`releaseApprovedContent()`).
 *   - Every claim flagged unproved is surfaced explicitly (zero invented proof).
 *   - Weekly pipeline report breaks down deals by segment × stage and compares each
 *     channel's CAC against Step 41's baseline — blocking extra spend on channels
 *     whose CAC is HIGHER (worse) than baseline (`BLOCKED_WORSE_THAN_BASELINE`).
 *   - Filters out synthetic/test accounts (`org-scopebrim-sandbox`, `comp-reviewer-demo`,
 *     or `isSynthetic: true`) so live pipeline metrics are never polluted.
 *   - Returns `INSUFFICIENT_DATA` honestly when `customersWon === 0` or baseline is unset.
 */

export const EXCLUDED_SYNTHETIC_DEAL_ORGS: readonly string[] = Object.freeze([
  "org-scopebrim-sandbox",
  "comp-reviewer-demo",
]);

export type GtmSegmentId = "agency_2_10" | "solo_web_dev" | "midsize_agency_15_40";

export type PipelineStage =
  | "first_contact"
  | "replied"
  | "demo_sandbox"
  | "pilot_negotiation"
  | "pilot_active"
  | "closed_won"
  | "closed_lost"
  | "opted_out";

export interface PipelineDealRow {
  readonly dealId: string; // Anonymized ID only — zero PII/company names in Git
  readonly orgId?: string;
  readonly isSynthetic?: boolean;
  readonly segment: GtmSegmentId;
  readonly stage: PipelineStage;
  readonly channel: string;
}

export interface ChannelSpendRow {
  readonly channel: string;
  readonly segment?: GtmSegmentId;
  readonly cashSpendUsd: number;
  readonly founderHours: number;
  readonly founderHourlyRateUsd: number;
  readonly customersWon: number;
}

export interface ContentDraftItem {
  readonly draftId: string;
  readonly segment: GtmSegmentId;
  readonly audience: "buyer" | "user" | "partner" | "investor";
  readonly title: string;
  readonly bodyPreview: string;
  readonly unprovedClaimsFlagged: readonly string[];
  readonly approvedByFounder: boolean;
}

export interface ChannelCacComparison {
  readonly channel: string;
  readonly segment?: GtmSegmentId;
  readonly totalCostUsd: number;
  readonly customersWon: number;
  readonly cacUsd: number | null;
  readonly baselineStatus:
    | "INSUFFICIENT_DATA"
    | "BEATS_BASELINE"
    | "MATCHES_BASELINE"
    | "BLOCKED_WORSE_THAN_BASELINE";
}

export interface WeeklyPipelineReport {
  readonly periodIso: string;
  readonly totalDeals: number;
  readonly syntheticDealsExcluded: number;
  readonly bySegmentAndStage: Readonly<Record<GtmSegmentId, Readonly<Record<PipelineStage, number>>>>;
  readonly channels: readonly ChannelCacComparison[];
}

const ALL_SEGMENTS: readonly GtmSegmentId[] = ["agency_2_10", "solo_web_dev", "midsize_agency_15_40"];
const ALL_STAGES: readonly PipelineStage[] = [
  "first_contact",
  "replied",
  "demo_sandbox",
  "pilot_negotiation",
  "pilot_active",
  "closed_won",
  "closed_lost",
  "opted_out",
];

/**
 * Drafts a scheduled weekly content item strictly starting unapproved (`approvedByFounder: false`).
 */
export function draftWeeklyContent(input: {
  readonly draftId: string;
  readonly segment: GtmSegmentId;
  readonly audience: "buyer" | "user" | "partner" | "investor";
  readonly title: string;
  readonly bodyPreview: string;
  readonly unprovedClaimsFlagged?: readonly string[];
}): ContentDraftItem {
  return Object.freeze({
    draftId: input.draftId,
    segment: input.segment,
    audience: input.audience,
    title: input.title,
    bodyPreview: input.bodyPreview,
    unprovedClaimsFlagged: Object.freeze([...(input.unprovedClaimsFlagged ?? [])]),
    approvedByFounder: false,
  });
}

/**
 * Human-approval gate before any content draft may be published or sent.
 */
export function releaseApprovedContent(
  drafts: readonly ContentDraftItem[],
  approvedBy: string
):
  | { readonly ok: true; readonly readyCount: number; readonly approvedBy: string }
  | { readonly ok: false; readonly reason: "HUMAN_APPROVAL_REQUIRED" | "UNPROVED_CLAIM_REQUIRES_FLAG_REVIEW" } {
  if (!approvedBy.trim() || drafts.some((d) => !d.approvedByFounder)) {
    return { ok: false, reason: "HUMAN_APPROVAL_REQUIRED" };
  }
  return { ok: true, readyCount: drafts.length, approvedBy };
}

/**
 * Computes weekly pipeline report by segment × stage and compares CAC by channel
 * against Step 41's measured baseline CAC (`null` when Step 41 has `0` wins yet).
 */
export function buildWeeklyPipelineReport(input: {
  readonly periodIso: string;
  readonly deals: readonly PipelineDealRow[];
  readonly channelSpend: readonly ChannelSpendRow[];
  readonly step41BaselineCacUsd: number | null;
}): WeeklyPipelineReport {
  const counts: Record<GtmSegmentId, Record<PipelineStage, number>> = {
    agency_2_10: {
      first_contact: 0, replied: 0, demo_sandbox: 0, pilot_negotiation: 0,
      pilot_active: 0, closed_won: 0, closed_lost: 0, opted_out: 0,
    },
    solo_web_dev: {
      first_contact: 0, replied: 0, demo_sandbox: 0, pilot_negotiation: 0,
      pilot_active: 0, closed_won: 0, closed_lost: 0, opted_out: 0,
    },
    midsize_agency_15_40: {
      first_contact: 0, replied: 0, demo_sandbox: 0, pilot_negotiation: 0,
      pilot_active: 0, closed_won: 0, closed_lost: 0, opted_out: 0,
    },
  };

  let syntheticDealsExcluded = 0;
  let totalDeals = 0;
  for (const deal of input.deals) {
    if (
      deal.isSynthetic ||
      (deal.orgId !== undefined && EXCLUDED_SYNTHETIC_DEAL_ORGS.includes(deal.orgId))
    ) {
      syntheticDealsExcluded += 1;
      continue;
    }
    counts[deal.segment][deal.stage] += 1;
    totalDeals += 1;
  }

  const channels: ChannelCacComparison[] = input.channelSpend.map((row) => {
    const totalCostUsd = Number((row.cashSpendUsd + row.founderHours * row.founderHourlyRateUsd).toFixed(2));
    const segProp = row.segment !== undefined ? { segment: row.segment } : {};
    if (row.customersWon <= 0) {
      return Object.freeze({
        channel: row.channel,
        ...segProp,
        totalCostUsd,
        customersWon: 0,
        cacUsd: null,
        baselineStatus: "INSUFFICIENT_DATA" as const,
      });
    }
    const cacUsd = Number((totalCostUsd / row.customersWon).toFixed(2));
    if (input.step41BaselineCacUsd === null) {
      return Object.freeze({
        channel: row.channel,
        ...segProp,
        totalCostUsd,
        customersWon: row.customersWon,
        cacUsd,
        baselineStatus: "INSUFFICIENT_DATA" as const,
      });
    }
    // Lower CAC is better; strictly higher CAC than Step 41 baseline is blocked.
    const baselineStatus =
      cacUsd < input.step41BaselineCacUsd
        ? "BEATS_BASELINE"
        : cacUsd === input.step41BaselineCacUsd
          ? "MATCHES_BASELINE"
          : "BLOCKED_WORSE_THAN_BASELINE";
    return Object.freeze({
      channel: row.channel,
      ...segProp,
      totalCostUsd,
      customersWon: row.customersWon,
      cacUsd,
      baselineStatus,
    });
  });

  // Freeze nested maps safely
  const frozenCounts: Record<GtmSegmentId, Readonly<Record<PipelineStage, number>>> = {
    agency_2_10: Object.freeze({ ...counts.agency_2_10 }),
    solo_web_dev: Object.freeze({ ...counts.solo_web_dev }),
    midsize_agency_15_40: Object.freeze({ ...counts.midsize_agency_15_40 }),
  };

  return Object.freeze({
    periodIso: input.periodIso,
    totalDeals,
    syntheticDealsExcluded,
    bySegmentAndStage: Object.freeze(frozenCounts),
    channels: Object.freeze(channels),
  });
}

/** Formats the report as clean Markdown for weekly Cron delivery (Mon 08:30 UTC / 13:30 PKT). */
export function formatWeeklyPipelineMarkdown(report: WeeklyPipelineReport): string {
  const lines: string[] = [
    `# Weekly Pipeline Report — ${report.periodIso}`,
    "",
    `- **Total tracked deals:** ${report.totalDeals}`,
    "",
    "## Deals by Segment & Stage",
    `| Segment | ${ALL_STAGES.join(" | ")} |`,
    `| --- | ${ALL_STAGES.map(() => "---").join(" | ")} |`,
  ];

  for (const seg of ALL_SEGMENTS) {
    const row = report.bySegmentAndStage[seg];
    lines.push(`| \`${seg}\` | ${ALL_STAGES.map((st) => row[st]).join(" | ")} |`);
  }

  lines.push(
    "",
    "## CAC by Channel vs. Step 41 Baseline",
    "| Channel | Total Cost (USD) | Won | CAC (USD) | Baseline Gate |",
    "| --- | --- | --- | --- | --- |"
  );

  for (const ch of report.channels) {
    const cacLabel = ch.cacUsd === null ? "`INSUFFICIENT_DATA`" : `$${ch.cacUsd.toFixed(2)}`;
    lines.push(`| \`${ch.channel}\` | $${ch.totalCostUsd.toFixed(2)} | ${ch.customersWon} | ${cacLabel} | \`${ch.baselineStatus}\` |`);
  }

  return lines.join("\n");
}

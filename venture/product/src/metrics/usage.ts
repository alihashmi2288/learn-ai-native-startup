import { randomUUID } from "node:crypto";
import type { TenantContext } from "../dsor/types.js";

/**
 * Step 25 — Per-Job Usage Tracking, Correlation IDs & Weekly Report.
 *  - Every job receives ONE correlation ID that follows worker, Workflow, MCP, and logs.
 *  - Every model call writes a usage row under strict company isolation (forced RLS in Neon).
 *  - Weekly report calculates verified autonomy rate (`accepted / total`).
 */

export const USAGE_TABLE_RLS_SQL = `
CREATE TABLE IF NOT EXISTS usage_events (
  usage_id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  job_id TEXT NOT NULL,
  correlation_id TEXT NOT NULL,
  kind_of_work TEXT NOT NULL,
  model TEXT NOT NULL,
  tokens_in INTEGER NOT NULL,
  tokens_out INTEGER NOT NULL,
  cost_usd NUMERIC(10, 6) NOT NULL,
  review_minutes NUMERIC(6, 2) NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('accepted', 'corrected')),
  cohort_week TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL
);
ALTER TABLE usage_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_events FORCE ROW LEVEL SECURITY;
CREATE POLICY usage_tenant ON usage_events
  USING (company_id = current_setting('app.company_id', true));
`.trim();

export interface UsageRow {
  readonly usageId: string;
  readonly companyId: string;
  readonly jobId: string;
  readonly correlationId: string;
  readonly kindOfWork: "simple_scope" | "storefront_mvp" | "complex_api";
  readonly model: string;
  readonly tokensIn: number;
  readonly tokensOut: number;
  readonly costUsd: number;
  readonly reviewMinutes: number;
  readonly outcome: "accepted" | "corrected";
  readonly cohortWeek: string;
  readonly createdAt: string;
}

export function createCorrelationId(): string {
  return `corr-${randomUUID()}`;
}

export class UsageLedger {
  private readonly rows: UsageRow[] = [];

  recordUsage(
    ctx: TenantContext,
    input: Omit<UsageRow, "usageId" | "companyId" | "createdAt"> & { createdAt?: string }
  ): UsageRow {
    const row: UsageRow = Object.freeze({
      usageId: `use-${randomUUID()}`,
      companyId: ctx.companyId, // ALWAYS from verified auth context
      jobId: input.jobId,
      correlationId: input.correlationId,
      kindOfWork: input.kindOfWork,
      model: input.model,
      tokensIn: input.tokensIn,
      tokensOut: input.tokensOut,
      costUsd: input.costUsd,
      reviewMinutes: input.reviewMinutes,
      outcome: input.outcome,
      cohortWeek: input.cohortWeek,
      createdAt: input.createdAt ?? new Date().toISOString(),
    });
    this.rows.push(row);
    return row;
  }

  listForCompany(ctx: TenantContext): readonly UsageRow[] {
    return this.rows.filter((r) => r.companyId === ctx.companyId);
  }

  listAllForOperatorReport(): readonly UsageRow[] {
    return [...this.rows];
  }
}

export interface WeeklyReport {
  readonly activeCompanies: number;
  readonly totalJobs: number;
  readonly totalCostUsd: number;
  readonly avgCostPerJobUsd: number;
  readonly acceptedWithoutCorrection: number;
  readonly corrected: number;
  readonly verifiedAutonomyRate: number;
  readonly cohorts: Readonly<Record<string, { companies: number; jobs: number }>>;
}

/**
 * Pure report builder computing cohort activity, unit cost, and verified autonomy rate.
 */
export function buildWeeklyReport(rows: readonly UsageRow[]): WeeklyReport {
  const companies = new Set<string>();
  const cohortCompanies = new Map<string, Set<string>>();
  const cohortJobs = new Map<string, number>();

  let totalCostUsd = 0;
  let accepted = 0;
  let corrected = 0;

  for (const r of rows) {
    companies.add(r.companyId);
    totalCostUsd += r.costUsd;
    if (r.outcome === "accepted") accepted += 1;
    else corrected += 1;

    if (!cohortCompanies.has(r.cohortWeek)) cohortCompanies.set(r.cohortWeek, new Set());
    cohortCompanies.get(r.cohortWeek)!.add(r.companyId);
    cohortJobs.set(r.cohortWeek, (cohortJobs.get(r.cohortWeek) ?? 0) + 1);
  }

  const totalJobs = rows.length;
  const cohorts: Record<string, { companies: number; jobs: number }> = {};
  for (const [week, set] of cohortCompanies.entries()) {
    cohorts[week] = { companies: set.size, jobs: cohortJobs.get(week) ?? 0 };
  }

  return {
    activeCompanies: companies.size,
    totalJobs,
    totalCostUsd: Number(totalCostUsd.toFixed(6)),
    avgCostPerJobUsd: totalJobs > 0 ? Number((totalCostUsd / totalJobs).toFixed(6)) : 0,
    acceptedWithoutCorrection: accepted,
    corrected,
    verifiedAutonomyRate: totalJobs > 0 ? Number((accepted / totalJobs).toFixed(4)) : 0,
    cohorts,
  };
}

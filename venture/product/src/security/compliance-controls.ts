import { randomUUID } from "node:crypto";
import type { TenantContext } from "../dsor/types.js";
import type { PlaceholderMappingStore } from "../privacy/filter.js";

/**
 * Step 33 — Security & Compliance Controls Built Into the Product:
 * 1. Append-only `AdminAuditLog` for events the DSoR door does NOT see
 *    (sign-ins, role changes, exports, deletions, admin actions).
 *    Record-level actions remain solely in DSoR (no duplicate audit copy).
 * 2. Monthly per-company Access Review generator (owner-only).
 * 3. Per-data-class Retention Policies + scheduled purge job.
 */

export type AdminAuditEventType =
  | "sign_in"
  | "role_change"
  | "data_export"
  | "company_deletion"
  | "admin_action";

export interface AdminAuditEntry {
  readonly eventId: string;
  readonly companyId: string;
  readonly actorUserId: string;
  readonly eventType: AdminAuditEventType;
  readonly targetId?: string;
  readonly summary: string;
  readonly occurredAt: string;
}

export class AdminAuditLog {
  private readonly entries: AdminAuditEntry[] = [];

  record(input: {
    readonly ctx: TenantContext;
    readonly eventType: AdminAuditEventType;
    readonly summary: string;
    readonly targetId?: string;
    readonly occurredAt?: string;
  }): AdminAuditEntry {
    const entry: AdminAuditEntry = Object.freeze({
      eventId: `aud-${randomUUID()}`,
      companyId: input.ctx.companyId,
      actorUserId: input.ctx.userId,
      eventType: input.eventType,
      ...(input.targetId !== undefined ? { targetId: input.targetId } : {}),
      summary: input.summary,
      occurredAt: input.occurredAt ?? new Date().toISOString(),
    });
    this.entries.push(entry);
    return entry;
  }

  /**
   * Strictly owner-only AND scoped to `ctx.companyId`.
   * Rejects viewers/reviewers and never exposes another company's events.
   */
  readForOwner(
    ctx: TenantContext
  ): { readonly ok: true; readonly entries: readonly AdminAuditEntry[] } | { readonly ok: false; readonly reason: "FORBIDDEN_OWNER_ONLY" } {
    if (ctx.role !== "owner") {
      return { ok: false, reason: "FORBIDDEN_OWNER_ONLY" };
    }
    const scoped = this.entries.filter((e) => e.companyId === ctx.companyId);
    return { ok: true, entries: scoped };
  }
}

export interface CompanyMemberRecord {
  readonly companyId: string;
  readonly userId: string;
  readonly role: "owner" | "reviewer" | "viewer";
  readonly lastSignInAt: string;
}

export interface AccessReviewReport {
  readonly reportId: string;
  readonly companyId: string;
  readonly period: string;
  readonly generatedAt: string;
  readonly members: readonly {
    readonly userId: string;
    readonly role: "owner" | "reviewer" | "viewer";
    readonly lastSignInAt: string;
    readonly confirmationRequired: true;
  }[];
}

/** Monthly per-company access review — owner-only, strictly tenant-scoped. */
export function generateMonthlyAccessReview(
  ctx: TenantContext,
  allMembers: readonly CompanyMemberRecord[],
  period: string
): { readonly ok: true; readonly report: AccessReviewReport } | { readonly ok: false; readonly reason: "FORBIDDEN_OWNER_ONLY" } {
  if (ctx.role !== "owner") {
    return { ok: false, reason: "FORBIDDEN_OWNER_ONLY" };
  }
  const companyMembers = allMembers
    .filter((m) => m.companyId === ctx.companyId)
    .map((m) =>
      Object.freeze({
        userId: m.userId,
        role: m.role,
        lastSignInAt: m.lastSignInAt,
        confirmationRequired: true as const,
      })
    );

  return {
    ok: true,
    report: Object.freeze({
      reportId: `ar-${randomUUID()}`,
      companyId: ctx.companyId,
      period,
      generatedAt: new Date().toISOString(),
      members: companyMembers,
    }),
  };
}

export interface RetentionPolicy {
  readonly dataClass: string;
  readonly maxRetentionDays: number;
  readonly notes: string;
}

/**
 * Explicit retention limits per data class (no "forever" prompt logs).
 */
export const RETENTION_POLICIES: readonly RetentionPolicy[] = Object.freeze([
  { dataClass: "placeholder_mappings", maxRetentionDays: 7, notes: "Auto-purged after 7 days" },
  { dataClass: "operational_id_logs", maxRetentionDays: 30, notes: "ID-only logs, zero raw client brief text" },
  { dataClass: "prompt_gateway_logs", maxRetentionDays: 30, notes: "Never retained forever; metadata preferred" },
  { dataClass: "mutable_workspace_and_embeddings", maxRetentionDays: 30, notes: "Pilot + 30 days after contract end (24h on delete request)" },
  { dataClass: "audit_and_decision_ids", maxRetentionDays: 365, notes: "Append-only IDs preserved 1 year; personal content erased via erasure record" },
]);

export interface ExpirableLogRecord {
  readonly id: string;
  readonly companyId: string;
  readonly dataClass: "operational_id_logs" | "prompt_gateway_logs" | "audit_and_decision_ids";
  readonly createdAtMs: number;
}

export interface RetentionJobResult {
  readonly ranAtMs: number;
  readonly placeholdersPurged: number;
  readonly logsPurged: number;
  readonly auditIdsPreserved: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Scheduled retention purge job (intended to run daily via Cloudflare Cron).
 * Deletes expired placeholder mappings and expired operational/prompt logs
 * while preserving append-only audit/decision IDs within their 365-day window.
 */
export function runScheduledRetentionJob(deps: {
  readonly nowMs: number;
  readonly placeholderStore?: PlaceholderMappingStore;
  readonly logs: ExpirableLogRecord[];
}): RetentionJobResult {
  const placeholdersPurged = deps.placeholderStore ? deps.placeholderStore.purgeExpired(deps.nowMs) : 0;

  let logsPurged = 0;
  let auditIdsPreserved = 0;

  for (let i = deps.logs.length - 1; i >= 0; i--) {
    const rec = deps.logs[i];
    if (!rec) continue;
    const policy = RETENTION_POLICIES.find((p) => p.dataClass === rec.dataClass);
    const maxDays = policy ? policy.maxRetentionDays : 30;
    const isExpired = deps.nowMs - rec.createdAtMs > maxDays * DAY_MS;

    if (rec.dataClass === "audit_and_decision_ids" && !isExpired) {
      auditIdsPreserved += 1;
      continue;
    }

    if (isExpired) {
      deps.logs.splice(i, 1);
      logsPurged += 1;
    }
  }

  return {
    ranAtMs: deps.nowMs,
    placeholdersPurged,
    logsPurged,
    auditIdsPreserved,
  };
}

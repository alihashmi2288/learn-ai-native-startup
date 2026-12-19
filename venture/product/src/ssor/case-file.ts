import { randomUUID } from "node:crypto";
import type { TenantContext } from "../dsor/types.js";

/**
 * SSoR (State System of Record) — Append-Only Case File for ScopeBrim.
 * Core rules:
 *  - Server assigns `origin` (observed | confirmed | reported | inferred); writer CANNOT raise trust.
 *  - Two timestamps on every record: `occurredAt` (when true) and `recordedAt` (when recorded).
 *  - Never edit/delete: corrections append a new record with `supersedesRecordId`.
 *  - Decisions are written BEFORE acting, citing KSoR versions and DSoR evidence IDs.
 */
export type CaseOrigin = "observed" | "confirmed" | "reported" | "inferred";
export type CaseRecordKind = "episode" | "claim" | "decision";

export interface MatterRow {
  readonly matterId: string;
  readonly companyId: string;
  readonly period: string;
  readonly title: string;
  readonly state: "open" | "waiting_review" | "approved" | "escalated" | "closed";
  readonly createdAt: string;
}

export interface CaseRecordRow {
  readonly recordId: string;
  readonly matterId: string;
  readonly companyId: string;
  readonly kind: CaseRecordKind;
  /** Server-assigned trust level — callers cannot spoof this. */
  readonly origin: CaseOrigin;
  readonly summary: string;
  readonly occurredAt: string;
  readonly recordedAt: string;
  readonly supersedesRecordId?: string | undefined;
  readonly ksorVersions?: readonly string[] | undefined;
  readonly dsorEvidenceId?: string | undefined;
  readonly dataPayload?: Record<string, unknown> | undefined;
}

export const SSOR_MIGRATION_SQL = `
ALTER TABLE matters ENABLE ROW LEVEL SECURITY;
ALTER TABLE matters FORCE ROW LEVEL SECURITY;
CREATE POLICY matters_tenant ON matters
  USING (company_id = current_setting('app.company_id', true));

ALTER TABLE case_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_records FORCE ROW LEVEL SECURITY;
CREATE POLICY case_records_tenant ON case_records
  USING (company_id = current_setting('app.company_id', true));
REVOKE UPDATE, DELETE ON case_records FROM scopebrim_app;
`.trim();

/**
 * Assigns origin strictly from the verified source channel on the server.
 */
export function assignServerOrigin(
  sourceChannel: "dsor_system" | "authorized_human" | "external_email" | "llm_model"
): CaseOrigin {
  switch (sourceChannel) {
    case "dsor_system":
      return "observed";
    case "authorized_human":
      return "confirmed";
    case "external_email":
      return "reported";
    case "llm_model":
      return "inferred";
  }
}

export class CaseFileStore {
  private readonly matters = new Map<string, MatterRow>();
  private readonly records: CaseRecordRow[] = [];

  openMatter(ctx: TenantContext, input: { matterId: string; period: string; title: string; nowIso?: string }): MatterRow {
    const existing = this.matters.get(input.matterId);
    if (existing) {
      if (existing.companyId !== ctx.companyId) {
        throw new Error("TENANT_MISMATCH");
      }
      return existing;
    }
    const row: MatterRow = Object.freeze({
      matterId: input.matterId,
      companyId: ctx.companyId,
      period: input.period,
      title: input.title,
      state: "open",
      createdAt: input.nowIso ?? new Date().toISOString(),
    });
    this.matters.set(row.matterId, row);
    return row;
  }

  appendRecord(
    ctx: TenantContext,
    input: {
      matterId: string;
      kind: CaseRecordKind;
      sourceChannel: "dsor_system" | "authorized_human" | "external_email" | "llm_model";
      summary: string;
      occurredAt: string;
      recordedAt?: string;
      supersedesRecordId?: string;
      ksorVersions?: readonly string[];
      dsorEvidenceId?: string;
      dataPayload?: Record<string, unknown>;
      /** Explicitly ignored if a caller tries to spoof origin! */
      requestedOrigin?: CaseOrigin;
    }
  ): CaseRecordRow {
    const matter = this.matters.get(input.matterId);
    if (!matter || matter.companyId !== ctx.companyId) {
      throw new Error("MATTER_NOT_FOUND_OR_TENANT_DENIED");
    }
    const origin = assignServerOrigin(input.sourceChannel);
    const row: CaseRecordRow = Object.freeze({
      recordId: `cr-${randomUUID()}`,
      matterId: input.matterId,
      companyId: ctx.companyId,
      kind: input.kind,
      origin,
      summary: input.summary,
      occurredAt: input.occurredAt,
      recordedAt: input.recordedAt ?? new Date().toISOString(),
      ...(input.supersedesRecordId ? { supersedesRecordId: input.supersedesRecordId } : {}),
      ...(input.ksorVersions ? { ksorVersions: [...input.ksorVersions] } : {}),
      ...(input.dsorEvidenceId ? { dsorEvidenceId: input.dsorEvidenceId } : {}),
      ...(input.dataPayload ? { dataPayload: { ...input.dataPayload } } : {}),
    });
    this.records.push(row);
    return row;
  }

  attemptMutateRecord(): never {
    throw new Error("SSOR_APPEND_ONLY: append a superseding record instead of editing or deleting");
  }

  listRecords(ctx: TenantContext, matterId: string): readonly CaseRecordRow[] {
    const matter = this.matters.get(matterId);
    if (!matter || matter.companyId !== ctx.companyId) {
      return [];
    }
    return this.records.filter((r) => r.companyId === ctx.companyId && r.matterId === matterId);
  }

  /**
   * Proves a brand-new worker with ZERO chat history can pick up a matter
   * from its append-only case file alone (resolving superseded records cleanly).
   */
  resumeMatterFromCaseFile(ctx: TenantContext, matterId: string): {
    matter: MatterRow;
    activeClaims: readonly CaseRecordRow[];
    decisions: readonly CaseRecordRow[];
    untrustedReportedInputs: readonly CaseRecordRow[];
  } {
    const matter = this.matters.get(matterId);
    if (!matter || matter.companyId !== ctx.companyId) {
      throw new Error("MATTER_NOT_FOUND_OR_TENANT_DENIED");
    }
    const all = this.listRecords(ctx, matterId);
    const supersededIds = new Set(all.map((r) => r.supersedesRecordId).filter(Boolean));
    const active = all.filter((r) => !supersededIds.has(r.recordId));

    return {
      matter,
      activeClaims: active.filter((r) => r.kind === "claim"),
      decisions: active.filter((r) => r.kind === "decision"),
      untrustedReportedInputs: active.filter((r) => r.origin === "reported"),
    };
  }
}

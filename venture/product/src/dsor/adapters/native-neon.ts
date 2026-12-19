import {
  type AuditEvent,
  type DecisionRecord,
  type IntentRecord,
  type ProposalDraftInput,
  type ProposalPort,
  type ProposalRecord,
  type ProposalStatus,
  type TenantContext,
} from "../types.js";

/**
 * Minimal Neon transaction interface so the exact same SQL RLS contract runs
 * against a live Neon pool in production AND an offline RLS simulator in tests.
 */
export interface NeonSqlExecutor {
  withTenantTx<T>(
    companyId: string,
    fn: (tx: {
      query<R>(sql: string, params?: readonly unknown[]): Promise<readonly R[]>;
    }) => Promise<T>
  ): Promise<T>;
}

/**
 * SQL migration excerpt documenting forced RLS + append-only audit permissions
 * for Neon Postgres (`scopebrim_app` role has NOBYPASSRLS and no UPDATE/DELETE on audit).
 */
export const NEON_DSOR_MIGRATION_SQL = `
ALTER TABLE proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposals FORCE ROW LEVEL SECURITY;
CREATE POLICY proposals_tenant ON proposals
  USING (company_id = current_setting('app.company_id', true));

ALTER TABLE dsor_audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE dsor_audit_events FORCE ROW LEVEL SECURITY;
REVOKE UPDATE, DELETE ON dsor_audit_events FROM scopebrim_app;
`.trim();

/** Native Neon adapter implementing ProposalPort strictly through tenant-scoped transactions. */
export class NativeNeonProposalAdapter implements ProposalPort {
  readonly adapterName = "native-neon" as const;

  constructor(private readonly db: NeonSqlExecutor) {}

  async listProposals(ctx: TenantContext): Promise<readonly ProposalRecord[]> {
    return this.db.withTenantTx(ctx.companyId, (tx) =>
      tx.query<ProposalRecord>("SELECT * FROM proposals WHERE company_id = $1 ORDER BY created_at DESC", [ctx.companyId])
    );
  }

  async getProposal(ctx: TenantContext, proposalId: string): Promise<ProposalRecord | null> {
    return this.db.withTenantTx(ctx.companyId, async (tx) => {
      const rows = await tx.query<ProposalRecord>(
        "SELECT * FROM proposals WHERE company_id = $1 AND proposal_id = $2",
        [ctx.companyId, proposalId]
      );
      return rows[0] ?? null;
    });
  }

  async findByIdempotencyKey(ctx: TenantContext, key: string): Promise<ProposalRecord | null> {
    return this.db.withTenantTx(ctx.companyId, async (tx) => {
      const rows = await tx.query<ProposalRecord>(
        "SELECT * FROM proposals WHERE company_id = $1 AND idempotency_key = $2",
        [ctx.companyId, key]
      );
      return rows[0] ?? null;
    });
  }

  async findPossibleDuplicate(
    ctx: TenantContext,
    input: Pick<ProposalDraftInput, "attachmentHash" | "clientRef" | "proposalDate" | "total">
  ): Promise<ProposalRecord | null> {
    return this.db.withTenantTx(ctx.companyId, async (tx) => {
      const rows = await tx.query<ProposalRecord>(
        "SELECT * FROM proposals WHERE company_id = $1 AND (attachment_hash = $2 OR (lower(client_ref) = lower($3) AND proposal_date = $4 AND amount_minor = $5 AND currency = $6)) LIMIT 1",
        [
          ctx.companyId,
          input.attachmentHash ?? null,
          input.clientRef,
          input.proposalDate,
          input.total.amountMinor,
          input.total.currency,
        ]
      );
      return rows[0] ?? null;
    });
  }

  async insertProposal(ctx: TenantContext, record: ProposalRecord): Promise<void> {
    if (record.companyId !== ctx.companyId) throw new Error("TENANT_MISMATCH");
    await this.db.withTenantTx(ctx.companyId, (tx) =>
      tx.query("INSERT INTO proposals VALUES ($1)", [record])
    );
  }

  async updateProposalStatus(
    ctx: TenantContext,
    proposalId: string,
    status: ProposalStatus,
    actorId: string,
    reason?: string
  ): Promise<ProposalRecord> {
    return this.db.withTenantTx(ctx.companyId, async (tx) => {
      const rows = await tx.query<ProposalRecord>(
        "UPDATE proposals SET status = $1, actor_id = $2, decision_reason = $3 WHERE company_id = $4 AND proposal_id = $5 RETURNING *",
        [status, actorId, reason ?? null, ctx.companyId, proposalId]
      );
      if (!rows[0]) throw new Error("NOT_FOUND");
      return rows[0];
    });
  }

  async recordDecision(ctx: TenantContext, record: DecisionRecord): Promise<void> {
    await this.db.withTenantTx(ctx.companyId, (tx) =>
      tx.query("INSERT INTO dsor_decisions VALUES ($1)", [record])
    );
  }

  async recordIntent(ctx: TenantContext, record: IntentRecord): Promise<void> {
    await this.db.withTenantTx(ctx.companyId, (tx) =>
      tx.query("INSERT INTO dsor_intents VALUES ($1)", [record])
    );
  }

  async appendAudit(ctx: TenantContext, event: AuditEvent): Promise<void> {
    await this.db.withTenantTx(ctx.companyId, (tx) =>
      tx.query("INSERT INTO dsor_audit_events VALUES ($1)", [event])
    );
  }

  async listAudit(ctx: TenantContext): Promise<readonly AuditEvent[]> {
    return this.db.withTenantTx(ctx.companyId, (tx) =>
      tx.query<AuditEvent>("SELECT * FROM dsor_audit_events WHERE company_id = $1", [ctx.companyId])
    );
  }

  async listDecisions(ctx: TenantContext): Promise<readonly DecisionRecord[]> {
    return this.db.withTenantTx(ctx.companyId, (tx) =>
      tx.query<DecisionRecord>("SELECT * FROM dsor_decisions WHERE company_id = $1", [ctx.companyId])
    );
  }

  async listIntents(ctx: TenantContext): Promise<readonly IntentRecord[]> {
    return this.db.withTenantTx(ctx.companyId, (tx) =>
      tx.query<IntentRecord>("SELECT * FROM dsor_intents WHERE company_id = $1", [ctx.companyId])
    );
  }

  async attemptMutateAudit(ctx: TenantContext, eventId: string): Promise<never> {
    await this.db.withTenantTx(ctx.companyId, (tx) =>
      tx.query("DELETE FROM dsor_audit_events WHERE event_id = $1", [eventId])
    );
    throw new Error("AUDIT_APPEND_ONLY: DELETE must be revoked for scopebrim_app");
  }
}

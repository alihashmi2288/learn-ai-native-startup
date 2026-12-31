import {
  type AuditEvent,
  type Currency,
  type DecisionRecord,
  type IntentRecord,
  type ProposalDraftInput,
  type ProposalPort,
  type ProposalRecord,
  type ProposalStatus,
  type TenantContext,
} from "../types.js";

/**
 * Minimal Neon transaction interface so the exact same parameterized PostgreSQL SQL
 * runs against live Neon PostgreSQL 18 (over Neon HTTP SQL or `pg` Pool) AND
 * against the offline RLS simulator in tests.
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
CREATE POLICY proposals_tenant_isolation ON proposals
  USING (company_id = current_setting('app.company_id', true))
  WITH CHECK (company_id = current_setting('app.company_id', true));

ALTER TABLE dsor_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE dsor_audit FORCE ROW LEVEL SECURITY;
REVOKE UPDATE, DELETE ON dsor_audit FROM scopebrim_app;
`.trim();

export interface DbProposalRow {
  readonly proposal_id: string;
  readonly company_id: string;
  readonly client_ref: string;
  readonly title: string;
  readonly summary: string;
  readonly attachment_hash?: string | null;
  readonly proposal_date?: string | null;
  readonly currency: Currency;
  readonly amount_minor: string | number;
  readonly status: ProposalStatus;
  readonly exclusions?: readonly string[] | string | null;
  readonly ksor_rules_cited?: readonly { id: string; version: string; status: "approved" | "draft" }[] | string | null;
  readonly idempotency_key: string;
  readonly version?: number | null;
  readonly created_at: string | Date;
  readonly approved_by?: string | null;
  readonly decision_reason?: string | null;
  readonly possible_duplicate_of?: string | null;
}

interface DbDecisionRow {
  readonly decision_id: string;
  readonly company_id: string;
  readonly actor_id: string;
  readonly operation: string;
  readonly allowed: boolean;
  readonly reason: string;
  readonly rules_checked: readonly string[] | string;
  readonly occurred_at: string | Date;
}

interface DbIntentRow {
  readonly intent_id: string;
  readonly company_id: string;
  readonly idempotency_key: string;
  readonly operation: string;
  readonly target_id?: string | null;
  readonly created_at: string | Date;
}

interface DbAuditRow {
  readonly event_id: string;
  readonly company_id: string;
  readonly actor_id: string;
  readonly operation: string;
  readonly outcome: AuditEvent["outcome"];
  readonly idempotency_key?: string | null;
  readonly detail: string;
  readonly rules_cited?: readonly string[] | string | null;
  readonly occurred_at: string | Date;
}

function parseJsonArray<T>(val: readonly T[] | string | null | undefined): readonly T[] {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function toIsoString(val: string | Date | undefined): string {
  if (!val) return new Date().toISOString();
  return val instanceof Date ? val.toISOString() : String(val);
}

function mapProposalRow(row: DbProposalRow): ProposalRecord {
  return {
    proposalId: row.proposal_id,
    companyId: row.company_id,
    clientRef: row.client_ref,
    title: row.title,
    summary: row.summary,
    attachmentHash: row.attachment_hash ?? undefined,
    proposalDate: row.proposal_date || toIsoString(row.created_at).slice(0, 10),
    total: {
      amountMinor: String(row.amount_minor),
      currency: row.currency,
    },
    exclusions: parseJsonArray<string>(row.exclusions),
    ksorRulesCited: parseJsonArray<{ id: string; version: string; status: "approved" | "draft" }>(
      row.ksor_rules_cited
    ),
    idempotencyKey: row.idempotency_key,
    status: row.status,
    version: Number(row.version ?? 1),
    createdAt: toIsoString(row.created_at),
    approvedBy: row.approved_by ?? undefined,
    decisionReason: row.decision_reason ?? undefined,
    possibleDuplicateOf: row.possible_duplicate_of ?? undefined,
  };
}

/**
 * Pure Web Standards Neon Serverless HTTP SQL executor.
 * Every query runs inside an atomic Neon HTTP transaction under
 * `SET LOCAL ROLE scopebrim_app` (`NOBYPASSRLS`) + `SELECT set_config('app.company_id', $1, true)`.
 */
export function createNeonHttpExecutor(databaseUrl: string): NeonSqlExecutor {
  const host = new URL(databaseUrl).hostname;
  const endpoint = `https://${host}/sql`;

  return {
    async withTenantTx<T>(
      companyId: string,
      fn: (tx: { query<R>(sql: string, params?: readonly unknown[]): Promise<readonly R[]> }) => Promise<T>
    ): Promise<T> {
      const tx = {
        async query<R>(sql: string, params: readonly unknown[] = []): Promise<readonly R[]> {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Neon-Connection-String": databaseUrl,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              queries: [
                { query: "SET LOCAL ROLE scopebrim_app" },
                { query: "SELECT set_config('app.company_id', $1, true)", params: [companyId] },
                { query: sql, params },
              ],
            }),
          });
          if (!res.ok) {
            const errText = await res.text().catch(() => "");
            throw new Error(`NEON_SQL_ERROR_${res.status}: ${errText.slice(0, 200)}`);
          }
          const data = (await res.json()) as {
            results?: Array<{ rows?: R[] }>;
            message?: string;
          };
          return data.results?.[2]?.rows ?? [];
        },
      };
      return fn(tx);
    },
  };
}

const PROPOSAL_COLUMNS = `
  proposal_id, company_id, client_ref, title, summary, attachment_hash, proposal_date,
  currency, amount_minor::text AS amount_minor, status, exclusions, ksor_rules_cited,
  idempotency_key, version, created_at, approved_by, decision_reason, possible_duplicate_of
`.trim();

/** Native Neon adapter implementing ProposalPort strictly through tenant-scoped PostgreSQL transactions. */
export class NativeNeonProposalAdapter implements ProposalPort {
  readonly adapterName = "native-neon" as const;

  constructor(private readonly db: NeonSqlExecutor) {}

  async listProposals(ctx: TenantContext): Promise<readonly ProposalRecord[]> {
    return this.db.withTenantTx(ctx.companyId, async (tx) => {
      const rows = await tx.query<DbProposalRow>(
        `SELECT ${PROPOSAL_COLUMNS} FROM proposals WHERE company_id = $1 ORDER BY created_at DESC`,
        [ctx.companyId]
      );
      return rows.map(mapProposalRow);
    });
  }

  async getProposal(ctx: TenantContext, proposalId: string): Promise<ProposalRecord | null> {
    return this.db.withTenantTx(ctx.companyId, async (tx) => {
      const rows = await tx.query<DbProposalRow>(
        `SELECT ${PROPOSAL_COLUMNS} FROM proposals WHERE company_id = $1 AND proposal_id = $2`,
        [ctx.companyId, proposalId]
      );
      return rows[0] ? mapProposalRow(rows[0]) : null;
    });
  }

  async findByIdempotencyKey(ctx: TenantContext, key: string): Promise<ProposalRecord | null> {
    return this.db.withTenantTx(ctx.companyId, async (tx) => {
      const rows = await tx.query<DbProposalRow>(
        `SELECT ${PROPOSAL_COLUMNS} FROM proposals WHERE company_id = $1 AND idempotency_key = $2`,
        [ctx.companyId, key]
      );
      return rows[0] ? mapProposalRow(rows[0]) : null;
    });
  }

  async findPossibleDuplicate(
    ctx: TenantContext,
    input: Pick<ProposalDraftInput, "attachmentHash" | "clientRef" | "proposalDate" | "total">
  ): Promise<ProposalRecord | null> {
    return this.db.withTenantTx(ctx.companyId, async (tx) => {
      const rows = await tx.query<DbProposalRow>(
        `SELECT ${PROPOSAL_COLUMNS} FROM proposals WHERE company_id = $1 AND (($2::text IS NOT NULL AND attachment_hash = $2) OR (lower(client_ref) = lower($3) AND proposal_date = $4 AND amount_minor = $5::bigint AND currency = $6)) LIMIT 1`,
        [
          ctx.companyId,
          input.attachmentHash ?? null,
          input.clientRef,
          input.proposalDate,
          input.total.amountMinor,
          input.total.currency,
        ]
      );
      return rows[0] ? mapProposalRow(rows[0]) : null;
    });
  }

  async insertProposal(ctx: TenantContext, record: ProposalRecord): Promise<void> {
    if (record.companyId !== ctx.companyId) throw new Error("TENANT_MISMATCH");
    await this.db.withTenantTx(ctx.companyId, (tx) =>
      tx.query(
        `INSERT INTO proposals (proposal_id, company_id, client_ref, title, summary, attachment_hash, proposal_date, currency, amount_minor, status, exclusions, ksor_rules_cited, idempotency_key, version, created_at, possible_duplicate_of)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::bigint, $10, $11::jsonb, $12::jsonb, $13, $14, $15::timestamptz, $16)`,
        [
          record.proposalId,
          record.companyId,
          record.clientRef,
          record.title,
          record.summary,
          record.attachmentHash ?? null,
          record.proposalDate,
          record.total.currency,
          record.total.amountMinor,
          record.status,
          JSON.stringify(record.exclusions),
          JSON.stringify(record.ksorRulesCited),
          record.idempotencyKey,
          record.version,
          record.createdAt,
          record.possibleDuplicateOf ?? null,
        ]
      )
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
      const rows = await tx.query<DbProposalRow>(
        `UPDATE proposals
         SET status = $1,
             version = version + 1,
             approved_by = CASE WHEN $1 = 'approved' THEN $2 ELSE approved_by END,
             decision_reason = COALESCE($3, decision_reason)
         WHERE company_id = $4 AND proposal_id = $5
         RETURNING ${PROPOSAL_COLUMNS}`,
        [status, actorId, reason ?? null, ctx.companyId, proposalId]
      );
      if (!rows[0]) throw new Error("NOT_FOUND");
      return mapProposalRow(rows[0]);
    });
  }

  async recordDecision(ctx: TenantContext, record: DecisionRecord): Promise<void> {
    await this.db.withTenantTx(ctx.companyId, (tx) =>
      tx.query(
        `INSERT INTO dsor_decisions (decision_id, company_id, actor_id, operation, allowed, reason, rules_checked, occurred_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::timestamptz)`,
        [
          record.decisionId,
          record.companyId,
          record.actorId,
          record.operation,
          record.allowed,
          record.reason,
          JSON.stringify(record.rulesChecked),
          record.timestamp,
        ]
      )
    );
  }

  async recordIntent(ctx: TenantContext, record: IntentRecord): Promise<void> {
    await this.db.withTenantTx(ctx.companyId, (tx) =>
      tx.query(
        `INSERT INTO dsor_intents (intent_id, company_id, idempotency_key, operation, target_id, created_at)
         VALUES ($1, $2, $3, $4, $5, $6::timestamptz)`,
        [
          record.intentId,
          record.companyId,
          record.idempotencyKey,
          record.operation,
          record.targetId ?? null,
          record.createdAt,
        ]
      )
    );
  }

  async appendAudit(ctx: TenantContext, event: AuditEvent): Promise<void> {
    await this.db.withTenantTx(ctx.companyId, (tx) =>
      tx.query(
        `INSERT INTO dsor_audit (event_id, company_id, actor_id, operation, outcome, idempotency_key, detail, rules_cited, occurred_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::timestamptz)`,
        [
          event.eventId,
          event.companyId,
          event.actorId,
          event.operation,
          event.outcome,
          event.idempotencyKey ?? null,
          event.detail,
          JSON.stringify(event.rulesCited),
          event.timestamp,
        ]
      )
    );
  }

  async listAudit(ctx: TenantContext): Promise<readonly AuditEvent[]> {
    return this.db.withTenantTx(ctx.companyId, async (tx) => {
      const rows = await tx.query<DbAuditRow>(
        `SELECT event_id, company_id, actor_id, operation, outcome, idempotency_key, detail, rules_cited, occurred_at
         FROM dsor_audit WHERE company_id = $1 ORDER BY occurred_at DESC`,
        [ctx.companyId]
      );
      return rows.map((r) => ({
        eventId: r.event_id,
        companyId: r.company_id,
        actorId: r.actor_id,
        operation: r.operation,
        outcome: r.outcome,
        idempotencyKey: r.idempotency_key ?? undefined,
        detail: r.detail,
        rulesCited: parseJsonArray<string>(r.rules_cited),
        timestamp: toIsoString(r.occurred_at),
      }));
    });
  }

  async listDecisions(ctx: TenantContext): Promise<readonly DecisionRecord[]> {
    return this.db.withTenantTx(ctx.companyId, async (tx) => {
      const rows = await tx.query<DbDecisionRow>(
        `SELECT decision_id, company_id, actor_id, operation, allowed, reason, rules_checked, occurred_at
         FROM dsor_decisions WHERE company_id = $1 ORDER BY occurred_at DESC`,
        [ctx.companyId]
      );
      return rows.map((r) => ({
        decisionId: r.decision_id,
        companyId: r.company_id,
        actorId: r.actor_id,
        operation: r.operation,
        allowed: Boolean(r.allowed),
        reason: r.reason,
        rulesChecked: parseJsonArray<string>(r.rules_checked),
        timestamp: toIsoString(r.occurred_at),
      }));
    });
  }

  async listIntents(ctx: TenantContext): Promise<readonly IntentRecord[]> {
    return this.db.withTenantTx(ctx.companyId, async (tx) => {
      const rows = await tx.query<DbIntentRow>(
        `SELECT intent_id, company_id, idempotency_key, operation, target_id, created_at
         FROM dsor_intents WHERE company_id = $1 ORDER BY created_at DESC`,
        [ctx.companyId]
      );
      return rows.map((r) => ({
        intentId: r.intent_id,
        companyId: r.company_id,
        idempotencyKey: r.idempotency_key,
        operation: r.operation,
        targetId: r.target_id ?? undefined,
        createdAt: toIsoString(r.created_at),
      }));
    });
  }

  async attemptMutateAudit(ctx: TenantContext, eventId: string): Promise<never> {
    await this.db.withTenantTx(ctx.companyId, (tx) =>
      tx.query("DELETE FROM dsor_audit WHERE event_id = $1", [eventId])
    );
    throw new Error("AUDIT_APPEND_ONLY: DELETE must be revoked for scopebrim_app");
  }
}

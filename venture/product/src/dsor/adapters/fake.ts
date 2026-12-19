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

/** In-memory adapter enforcing strict companyId scoping and append-only audit logs. */
export class FakeProposalAdapter implements ProposalPort {
  readonly adapterName = "fake" as const;

  private readonly proposals = new Map<string, ProposalRecord>();
  private readonly decisions: DecisionRecord[] = [];
  private readonly intents: IntentRecord[] = [];
  private readonly audits: AuditEvent[] = [];

  /** Optional fault-injection toggle for OUTCOME_UNKNOWN contract testing. */
  public failNextInsertAmbiguously = false;

  async listProposals(ctx: TenantContext): Promise<readonly ProposalRecord[]> {
    return [...this.proposals.values()].filter((p) => p.companyId === ctx.companyId);
  }

  async getProposal(ctx: TenantContext, proposalId: string): Promise<ProposalRecord | null> {
    const row = this.proposals.get(proposalId);
    if (!row || row.companyId !== ctx.companyId) {
      return null;
    }
    return row;
  }

  async findByIdempotencyKey(ctx: TenantContext, key: string): Promise<ProposalRecord | null> {
    for (const row of this.proposals.values()) {
      if (row.companyId === ctx.companyId && row.idempotencyKey === key) {
        return row;
      }
    }
    return null;
  }

  async findPossibleDuplicate(
    ctx: TenantContext,
    input: Pick<ProposalDraftInput, "attachmentHash" | "clientRef" | "proposalDate" | "total">
  ): Promise<ProposalRecord | null> {
    for (const row of this.proposals.values()) {
      if (row.companyId !== ctx.companyId) continue;
      if (input.attachmentHash && row.attachmentHash === input.attachmentHash) {
        return row;
      }
      if (
        row.clientRef.toLowerCase() === input.clientRef.toLowerCase() &&
        row.proposalDate === input.proposalDate &&
        row.total.amountMinor === input.total.amountMinor &&
        row.total.currency === input.total.currency
      ) {
        return row;
      }
    }
    return null;
  }

  async insertProposal(ctx: TenantContext, record: ProposalRecord): Promise<void> {
    if (record.companyId !== ctx.companyId) {
      throw new Error("TENANT_MISMATCH");
    }
    if (this.failNextInsertAmbiguously) {
      this.failNextInsertAmbiguously = false;
      throw new Error("NETWORK_RESET_AFTER_SEND");
    }
    this.proposals.set(record.proposalId, Object.freeze({ ...record }));
  }

  async updateProposalStatus(
    ctx: TenantContext,
    proposalId: string,
    status: ProposalStatus,
    actorId: string,
    reason?: string
  ): Promise<ProposalRecord> {
    const existing = await this.getProposal(ctx, proposalId);
    if (!existing) {
      throw new Error("NOT_FOUND");
    }
    const updated: ProposalRecord = Object.freeze({
      ...existing,
      status,
      version: existing.version + 1,
      approvedBy: status === "approved" ? actorId : existing.approvedBy,
      decisionReason: reason ?? existing.decisionReason,
    });
    this.proposals.set(proposalId, updated);
    return updated;
  }

  async recordDecision(ctx: TenantContext, record: DecisionRecord): Promise<void> {
    if (record.companyId !== ctx.companyId) throw new Error("TENANT_MISMATCH");
    this.decisions.push(Object.freeze({ ...record }));
  }

  async recordIntent(ctx: TenantContext, record: IntentRecord): Promise<void> {
    if (record.companyId !== ctx.companyId) throw new Error("TENANT_MISMATCH");
    this.intents.push(Object.freeze({ ...record }));
  }

  async appendAudit(ctx: TenantContext, event: AuditEvent): Promise<void> {
    if (event.companyId !== ctx.companyId) throw new Error("TENANT_MISMATCH");
    this.audits.push(Object.freeze({ ...event }));
  }

  async listAudit(ctx: TenantContext): Promise<readonly AuditEvent[]> {
    return this.audits.filter((e) => e.companyId === ctx.companyId);
  }

  async listDecisions(ctx: TenantContext): Promise<readonly DecisionRecord[]> {
    return this.decisions.filter((d) => d.companyId === ctx.companyId);
  }

  async listIntents(ctx: TenantContext): Promise<readonly IntentRecord[]> {
    return this.intents.filter((i) => i.companyId === ctx.companyId);
  }

  async attemptMutateAudit(_ctx: TenantContext, _eventId: string): Promise<never> {
    throw new Error("AUDIT_APPEND_ONLY: UPDATE and DELETE are forbidden on dsor_audit_events");
  }
}

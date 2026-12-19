import { randomUUID } from "node:crypto";
import {
  type ApprovalDecisionInput,
  type AuditEvent,
  type DecisionRecord,
  type DsorResult,
  type IntentRecord,
  type ProposalDraftInput,
  type ProposalPort,
  type ProposalRecord,
  type TenantContext,
  isValidMinorAmount,
} from "./types.js";

const DEFAULT_APPROVAL_THRESHOLD_MINOR = 500_000n; // $5,000.00 / 5,000.00 major units

export interface DsorDoorOptions {
  readonly approvalThresholdMinor?: bigint;
  /** Must be true ONLY in dev/sandbox when KSoR rules are still status: draft. */
  readonly allowDraftKsorInSandbox?: boolean;
  readonly now?: () => Date;
}

export class DsorDoor {
  private readonly threshold: bigint;
  private readonly allowDraftKsor: boolean;
  private readonly now: () => Date;

  constructor(private readonly port: ProposalPort, options: DsorDoorOptions = {}) {
    this.threshold = options.approvalThresholdMinor ?? DEFAULT_APPROVAL_THRESHOLD_MINOR;
    this.allowDraftKsor = options.allowDraftKsorInSandbox ?? false;
    this.now = options.now ?? (() => new Date());
  }

  private assertIdentity(ctx: TenantContext): string | null {
    if (!ctx.verifiedToken || !ctx.companyId.trim() || !ctx.userId.trim()) {
      return "IDENTITY_UNVERIFIED: verified token with companyId and userId is required";
    }
    return null;
  }

  private async logDecision(
    ctx: TenantContext,
    operation: string,
    allowed: boolean,
    reason: string,
    rulesChecked: readonly string[]
  ): Promise<DecisionRecord> {
    const record: DecisionRecord = {
      decisionId: `dec-${randomUUID()}`,
      companyId: ctx.companyId,
      actorId: ctx.userId,
      operation,
      allowed,
      reason,
      rulesChecked,
      timestamp: this.now().toISOString(),
    };
    await this.port.recordDecision(ctx, record);
    return record;
  }

  private async logIntent(
    ctx: TenantContext,
    operation: string,
    idempotencyKey: string,
    targetId?: string
  ): Promise<IntentRecord> {
    const intent: IntentRecord = {
      intentId: `int-${randomUUID()}`,
      companyId: ctx.companyId,
      idempotencyKey,
      operation,
      targetId,
      createdAt: this.now().toISOString(),
    };
    await this.port.recordIntent(ctx, intent);
    return intent;
  }

  private async logAudit(
    ctx: TenantContext,
    operation: string,
    outcome: AuditEvent["outcome"],
    detail: string,
    rulesCited: readonly string[],
    idempotencyKey?: string
  ): Promise<AuditEvent> {
    const event: AuditEvent = {
      eventId: `aud-${randomUUID()}`,
      companyId: ctx.companyId,
      actorId: ctx.userId,
      operation,
      outcome,
      idempotencyKey,
      detail,
      rulesCited,
      timestamp: this.now().toISOString(),
    };
    await this.port.appendAudit(ctx, event);
    return event;
  }

  async listProposals(ctx: TenantContext): Promise<DsorResult<readonly ProposalRecord[]>> {
    const idErr = this.assertIdentity(ctx);
    if (idErr) {
      throw new Error(idErr);
    }
    const decision = await this.logDecision(ctx, "list_proposals", true, "Authenticated read", ["auth-tenant"]);
    const rows = await this.port.listProposals(ctx);
    const audit = await this.logAudit(ctx, "list_proposals", "APPLIED", `Returned ${rows.length} rows`, ["auth-tenant"]);
    return { status: "APPLIED", data: rows, reason: "ok", decisionId: decision.decisionId, auditEventId: audit.eventId };
  }

  async getProposal(ctx: TenantContext, proposalId: string): Promise<DsorResult<ProposalRecord | null>> {
    const idErr = this.assertIdentity(ctx);
    if (idErr) {
      throw new Error(idErr);
    }
    const decision = await this.logDecision(ctx, "get_proposal", true, "Authenticated read", ["auth-tenant"]);
    const row = await this.port.getProposal(ctx, proposalId);
    const audit = await this.logAudit(
      ctx,
      "get_proposal",
      "APPLIED",
      row ? `Read ${proposalId}` : `Not found or unauthorized ${proposalId}`,
      ["auth-tenant"]
    );
    return { status: "APPLIED", data: row, reason: row ? "ok" : "not_found", decisionId: decision.decisionId, auditEventId: audit.eventId };
  }

  async createProposalDraft(
    ctx: TenantContext,
    input: ProposalDraftInput
  ): Promise<DsorResult<ProposalRecord>> {
    const idErr = this.assertIdentity(ctx);
    if (idErr) {
      throw new Error(idErr);
    }

    const rulesChecked = input.ksorRulesCited.map((r) => `${r.id}@${r.version}`);

    // 1. Authority check (viewer is read-only)
    if (ctx.role === "viewer") {
      const dec = await this.logDecision(ctx, "create_proposal_draft", false, "Role viewer cannot create drafts", rulesChecked);
      const aud = await this.logAudit(ctx, "create_proposal_draft", "DENIED", "Role viewer denied", rulesChecked, input.idempotencyKey);
      return { status: "DENIED", reason: "ROLE_DENIED: viewer is read-only", decisionId: dec.decisionId, auditEventId: aud.eventId };
    }

    // 2. Rules check: exact decimal minor-unit money
    if (!isValidMinorAmount(input.total.amountMinor)) {
      const dec = await this.logDecision(ctx, "create_proposal_draft", false, "Invalid non-integer minor amount", rulesChecked);
      const aud = await this.logAudit(ctx, "create_proposal_draft", "DENIED", "INVALID_AMOUNT", rulesChecked, input.idempotencyKey);
      return { status: "DENIED", reason: "INVALID_AMOUNT: exact integer minor units required", decisionId: dec.decisionId, auditEventId: aud.eventId };
    }

    // 3. KSoR admission check: block unapproved draft rules outside sandbox
    const hasDraftRule = input.ksorRulesCited.some((r) => r.status === "draft");
    if (hasDraftRule && !this.allowDraftKsor) {
      const dec = await this.logDecision(ctx, "create_proposal_draft", false, "Unapproved draft KSoR rule refused", rulesChecked);
      const aud = await this.logAudit(ctx, "create_proposal_draft", "DENIED", "KSOR_DRAFT_REFUSED", rulesChecked, input.idempotencyKey);
      return {
        status: "DENIED",
        reason: "KSOR_DRAFT_REFUSED: only approved KSoR rules may govern customer proposals",
        decisionId: dec.decisionId,
        auditEventId: aud.eventId,
      };
    }

    // 4. Replay safety / idempotency check
    const existing = await this.port.findByIdempotencyKey(ctx, input.idempotencyKey);
    if (existing) {
      const dec = await this.logDecision(ctx, "create_proposal_draft", true, "Idempotent replay recognized", rulesChecked);
      const aud = await this.logAudit(
        ctx,
        "create_proposal_draft",
        "ALREADY_APPLIED",
        `Reused ${existing.proposalId}`,
        rulesChecked,
        input.idempotencyKey
      );
      return {
        status: "ALREADY_APPLIED",
        data: existing,
        reason: "Idempotent replay: existing draft returned without duplication",
        decisionId: dec.decisionId,
        auditEventId: aud.eventId,
      };
    }

    // 5. Duplicate detection (same attachment hash OR same clientRef + date + amount)
    const possibleDup = await this.port.findPossibleDuplicate(ctx, input);
    const overThreshold = BigInt(input.total.amountMinor) >= this.threshold;
    const status = overThreshold ? "awaiting_approval" : "draft";

    // Record decision BEFORE answering & intent BEFORE side effect
    const dec = await this.logDecision(
      ctx,
      "create_proposal_draft",
      true,
      overThreshold ? "Draft created and routed to awaiting_approval (threshold)" : "Draft created",
      rulesChecked
    );
    const intent = await this.logIntent(ctx, "create_proposal_draft", input.idempotencyKey);

    const record: ProposalRecord = {
      ...input,
      proposalId: `prop-${randomUUID()}`,
      companyId: ctx.companyId,
      status,
      version: 1,
      createdAt: this.now().toISOString(),
      possibleDuplicateOf: possibleDup?.proposalId,
    };

    try {
      await this.port.insertProposal(ctx, record);
    } catch {
      const aud = await this.logAudit(
        ctx,
        "create_proposal_draft",
        "OUTCOME_UNKNOWN",
        "Write threw an ambiguous error; do not blindly retry",
        rulesChecked,
        input.idempotencyKey
      );
      return {
        status: "OUTCOME_UNKNOWN",
        reason: "OUTCOME_UNKNOWN: adapter write failed ambiguously; reconcile before retrying",
        decisionId: dec.decisionId,
        intentId: intent.intentId,
        auditEventId: aud.eventId,
      };
    }

    const outStatus = overThreshold ? "PENDING_APPROVAL" : "APPLIED";
    const aud = await this.logAudit(
      ctx,
      "create_proposal_draft",
      outStatus,
      possibleDup ? `Created ${record.proposalId} (possible duplicate of ${possibleDup.proposalId})` : `Created ${record.proposalId}`,
      rulesChecked,
      input.idempotencyKey
    );

    return {
      status: outStatus,
      data: record,
      reason: overThreshold
        ? "Created and paused for human approval (amount meets/exceeds threshold)"
        : possibleDup
        ? `Created with duplicate warning referencing ${possibleDup.proposalId}`
        : "Created",
      decisionId: dec.decisionId,
      intentId: intent.intentId,
      auditEventId: aud.eventId,
    };
  }

  async recordApprovalDecision(
    ctx: TenantContext,
    input: ApprovalDecisionInput
  ): Promise<DsorResult<ProposalRecord>> {
    const idErr = this.assertIdentity(ctx);
    if (idErr) {
      throw new Error(idErr);
    }

    if (ctx.role === "viewer") {
      const dec = await this.logDecision(ctx, "record_approval_decision", false, "Viewer cannot approve or reject", ["rule-20"]);
      const aud = await this.logAudit(ctx, "record_approval_decision", "DENIED", "ROLE_DENIED", ["rule-20"], input.idempotencyKey);
      return { status: "DENIED", reason: "ROLE_DENIED: viewer cannot approve proposals", decisionId: dec.decisionId, auditEventId: aud.eventId };
    }

    const target = await this.port.getProposal(ctx, input.proposalId);
    if (!target) {
      const dec = await this.logDecision(ctx, "record_approval_decision", false, "Proposal not found for tenant", ["rule-20"]);
      const aud = await this.logAudit(ctx, "record_approval_decision", "DENIED", "NOT_FOUND", ["rule-20"], input.idempotencyKey);
      return { status: "DENIED", reason: "NOT_FOUND: proposal not accessible for this tenant", decisionId: dec.decisionId, auditEventId: aud.eventId };
    }

    const dec = await this.logDecision(ctx, "record_approval_decision", true, `Decision recorded: ${input.decision}`, ["rule-20"]);
    const intent = await this.logIntent(ctx, "record_approval_decision", input.idempotencyKey, input.proposalId);

    const updated = await this.port.updateProposalStatus(ctx, input.proposalId, input.decision, ctx.userId, input.reason);
    const aud = await this.logAudit(
      ctx,
      "record_approval_decision",
      "APPLIED",
      `${input.proposalId} -> ${input.decision}: ${input.reason}`,
      ["rule-20"],
      input.idempotencyKey
    );

    return {
      status: "APPLIED",
      data: updated,
      reason: `Approval decision recorded: ${input.decision}`,
      decisionId: dec.decisionId,
      intentId: intent.intentId,
      auditEventId: aud.eventId,
    };
  }

  async markProposalReadyToSend(
    ctx: TenantContext,
    proposalId: string,
    idempotencyKey: string
  ): Promise<DsorResult<ProposalRecord>> {
    const idErr = this.assertIdentity(ctx);
    if (idErr) {
      throw new Error(idErr);
    }

    const target = await this.port.getProposal(ctx, proposalId);
    if (!target) {
      const dec = await this.logDecision(ctx, "mark_ready_to_send", false, "Proposal not found for tenant", ["rule-20"]);
      const aud = await this.logAudit(ctx, "mark_ready_to_send", "DENIED", "NOT_FOUND", ["rule-20"], idempotencyKey);
      return { status: "DENIED", reason: "NOT_FOUND", decisionId: dec.decisionId, auditEventId: aud.eventId };
    }

    if (target.status !== "approved") {
      const dec = await this.logDecision(ctx, "mark_ready_to_send", false, "Human approval required first (rule-20)", ["rule-20"]);
      const aud = await this.logAudit(
        ctx,
        "mark_ready_to_send",
        "DENIED",
        `Blocked status=${target.status}`,
        ["rule-20"],
        idempotencyKey
      );
      return {
        status: "DENIED",
        reason: `APPROVAL_REQUIRED: proposal status is ${target.status}, must be approved first`,
        decisionId: dec.decisionId,
        auditEventId: aud.eventId,
      };
    }

    const dec = await this.logDecision(ctx, "mark_ready_to_send", true, "Approved proposal marked ready", ["rule-20"]);
    const intent = await this.logIntent(ctx, "mark_ready_to_send", idempotencyKey, proposalId);
    const updated = await this.port.updateProposalStatus(ctx, proposalId, "ready_to_send", ctx.userId, "Ready to send");
    const aud = await this.logAudit(ctx, "mark_ready_to_send", "APPLIED", `${proposalId} -> ready_to_send`, ["rule-20"], idempotencyKey);

    return {
      status: "APPLIED",
      data: updated,
      reason: "Marked ready to send",
      decisionId: dec.decisionId,
      intentId: intent.intentId,
      auditEventId: aud.eventId,
    };
  }
}

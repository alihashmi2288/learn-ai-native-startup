export type Role = "owner" | "estimator" | "viewer";

export type Currency = "USD" | "AED" | "PKR";

/** Exact decimal money represented as minor-unit integer string + ISO currency. */
export interface ExactMoney {
  readonly amountMinor: string; // integer string in cents/fils/paisa (avoids IEEE-754 drift)
  readonly currency: Currency;
}

export interface TenantContext {
  readonly companyId: string;
  readonly userId: string;
  readonly role: Role;
  readonly verifiedToken: true;
}

export type ProposalStatus =
  | "draft"
  | "awaiting_approval"
  | "approved"
  | "changes_requested"
  | "ready_to_send";

export interface ProposalDraftInput {
  readonly clientRef: string;
  readonly title: string;
  readonly summary: string;
  readonly attachmentHash?: string | undefined;
  readonly proposalDate: string;
  readonly total: ExactMoney;
  readonly exclusions: readonly string[];
  readonly ksorRulesCited: readonly { id: string; version: string; status: "approved" | "draft" }[];
  readonly idempotencyKey: string;
}

export interface ProposalRecord extends ProposalDraftInput {
  readonly proposalId: string;
  readonly companyId: string;
  readonly status: ProposalStatus;
  readonly version: number;
  readonly createdAt: string;
  readonly approvedBy?: string | undefined;
  readonly decisionReason?: string | undefined;
  readonly possibleDuplicateOf?: string | undefined;
}

export interface DecisionRecord {
  readonly decisionId: string;
  readonly companyId: string;
  readonly actorId: string;
  readonly operation: string;
  readonly allowed: boolean;
  readonly reason: string;
  readonly rulesChecked: readonly string[];
  readonly timestamp: string;
}

export interface IntentRecord {
  readonly intentId: string;
  readonly companyId: string;
  readonly idempotencyKey: string;
  readonly operation: string;
  readonly targetId?: string | undefined;
  readonly createdAt: string;
}

export interface AuditEvent {
  readonly eventId: string;
  readonly companyId: string;
  readonly actorId: string;
  readonly operation: string;
  readonly outcome: DsorOutcomeStatus;
  readonly idempotencyKey?: string | undefined;
  readonly detail: string;
  readonly rulesCited: readonly string[];
  readonly timestamp: string;
}

export type DsorOutcomeStatus =
  | "APPLIED"
  | "ALREADY_APPLIED"
  | "DENIED"
  | "OUTCOME_UNKNOWN"
  | "PENDING_APPROVAL";

export interface DsorResult<T> {
  readonly status: DsorOutcomeStatus;
  readonly data?: T;
  readonly reason: string;
  readonly decisionId: string;
  readonly intentId?: string;
  readonly auditEventId: string;
}

export interface ApprovalDecisionInput {
  readonly proposalId: string;
  readonly decision: "approved" | "changes_requested";
  readonly reason: string;
  readonly idempotencyKey: string;
}

export interface ProposalPort {
  readonly adapterName: "fake" | "native-neon";
  listProposals(ctx: TenantContext): Promise<readonly ProposalRecord[]>;
  getProposal(ctx: TenantContext, proposalId: string): Promise<ProposalRecord | null>;
  findByIdempotencyKey(ctx: TenantContext, key: string): Promise<ProposalRecord | null>;
  findPossibleDuplicate(
    ctx: TenantContext,
    input: Pick<ProposalDraftInput, "attachmentHash" | "clientRef" | "proposalDate" | "total">
  ): Promise<ProposalRecord | null>;
  insertProposal(ctx: TenantContext, record: ProposalRecord): Promise<void>;
  updateProposalStatus(
    ctx: TenantContext,
    proposalId: string,
    status: ProposalStatus,
    actorId: string,
    reason?: string
  ): Promise<ProposalRecord>;
  recordDecision(ctx: TenantContext, record: DecisionRecord): Promise<void>;
  recordIntent(ctx: TenantContext, record: IntentRecord): Promise<void>;
  appendAudit(ctx: TenantContext, event: AuditEvent): Promise<void>;
  listAudit(ctx: TenantContext): Promise<readonly AuditEvent[]>;
  listDecisions(ctx: TenantContext): Promise<readonly DecisionRecord[]>;
  listIntents(ctx: TenantContext): Promise<readonly IntentRecord[]>;
  /** Explicit guard proving audit rows cannot be mutated or deleted by app role. */
  attemptMutateAudit(ctx: TenantContext, eventId: string): Promise<never>;
}

export function isValidMinorAmount(value: string): boolean {
  return /^\d+$/.test(value);
}

export function addMinor(a: string, b: string): string {
  return (BigInt(a) + BigInt(b)).toString();
}

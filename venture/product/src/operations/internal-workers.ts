import { randomUUID } from "node:crypto";
import {
  WorkerControlPlane,
  assertWorkerCanCallTool,
  type DataClass,
  type WorkerDefinition,
} from "../platform/control-plane.js";
import type { AdminAuditLog } from "../security/compliance-controls.js";
import type { TenantContext } from "../dsor/types.js";

/**
 * Step 46 — ScopeBrim Internal Tenant & Operations Workers
 *
 * Registers ScopeBrim itself as internal tenant `org-scopebrim-internal` inside
 * the existing `WorkerControlPlane` with two governed internal workers:
 *   1. `support_triage_worker` (answers routine approved-doc questions; escalates SEV-0/1,
 *      refunds > $10.00, and unanswered questions)
 *   2. `renewal_tracker_worker` (stages reminders for on-track renewals; escalates missed
 *      targets, price changes, free extensions, and churn risks — never auto-sends overrides)
 *
 * Hard walls enforced in code:
 *   - Internal tenant CANNOT read any customer company's private proposal briefs/content
 *     (only minimal non-PII `ContractMetadata`).
 *   - Every tool call checks `assertWorkerCanCallTool()` against the versioned contract.
 *   - Escalations reach a named role with explicit SLA minutes, reason, and `AdminAuditLog` record.
 *   - Strict TypeScript (no unsafe type-erasure casts).
 */

export const INTERNAL_TENANT_ID = "org-scopebrim-internal";
export const SUPPORT_TRIAGE_WORKER_ID = "support_triage_worker";
export const RENEWAL_TRACKER_WORKER_ID = "renewal_tracker_worker";

export const INTERNAL_TENANT_OWNER_CTX: TenantContext = Object.freeze({
  companyId: INTERNAL_TENANT_ID,
  userId: "internal-ops-owner",
  role: "owner",
  verifiedToken: true,
});

export type EscalationTargetRole = "On-call Security / Founder" | "Founder";
export type EscalationSeverity = "SEV-0" | "SEV-1" | "NORMAL";

export interface InternalEscalationRecord {
  readonly escalationId: string;
  readonly internalTenantId: typeof INTERNAL_TENANT_ID;
  readonly workerId: string;
  readonly workerVersion: string;
  readonly targetRole: EscalationTargetRole;
  readonly severity: EscalationSeverity;
  readonly slaMinutes: number;
  readonly reason: string;
  readonly referenceId: string;
  readonly createdAt: string;
  readonly dueAt: string;
  readonly status: "pending_human" | "resolved";
}

export interface ApprovedHelpDoc {
  readonly docId: string;
  readonly title: string;
  readonly keywords: readonly string[];
  readonly answer: string;
  readonly approved: boolean;
}

export interface SupportTicketInput {
  readonly ticketId: string;
  readonly question: string;
  readonly involvesCrossTenantOrSecurity?: boolean;
  readonly involvesOutageOrDataLoss?: boolean;
  readonly refundRequestedCents?: number;
  readonly dataClass?: DataClass;
}

export type SupportTriageResult =
  | {
      readonly ok: true;
      readonly action: "answered_from_doc";
      readonly docId: string;
      readonly reply: string;
    }
  | {
      readonly ok: true;
      readonly action: "escalated";
      readonly escalation: InternalEscalationRecord;
    }
  | {
      readonly ok: false;
      readonly reason: string;
    };

/** Minimal non-PII contract view permitted across customer tenants for renewal tracking. */
export interface ContractMetadata {
  readonly companyId: string;
  readonly planId: "solo_starter" | "agency_team";
  readonly contractEndDate: string;
  readonly daysUntilRenewal: number;
  readonly acceptedCount: number;
  readonly targetMet: boolean;
  readonly priceChangeRequested?: boolean;
  readonly freeExtensionRequested?: boolean;
  readonly churnSignal?: boolean;
}

export type RenewalActionResult =
  | {
      readonly ok: true;
      readonly action: "reminder_staged";
      readonly companyId: string;
      readonly planId: "solo_starter" | "agency_team";
      readonly draftMessage: string;
    }
  | {
      readonly ok: true;
      readonly action: "not_due_yet";
      readonly companyId: string;
      readonly daysUntilRenewal: number;
    }
  | {
      readonly ok: true;
      readonly action: "escalated";
      readonly escalation: InternalEscalationRecord;
    }
  | {
      readonly ok: false;
      readonly reason: string;
    };

export const SUPPORT_TRIAGE_CONTRACT: WorkerDefinition = Object.freeze({
  workerId: SUPPORT_TRIAGE_WORKER_ID,
  version: "1.0.0",
  lifecycle: "active",
  allowedTools: Object.freeze([
    "lookup_approved_help_doc",
    "classify_ticket_severity",
    "queue_escalation",
  ]),
  allowedDataClasses: Object.freeze(["public", "synthetic"] as const),
});

export const RENEWAL_TRACKER_CONTRACT: WorkerDefinition = Object.freeze({
  workerId: RENEWAL_TRACKER_WORKER_ID,
  version: "1.0.0",
  lifecycle: "active",
  allowedTools: Object.freeze([
    "read_contract_metadata",
    "draft_renewal_reminder",
    "queue_escalation",
  ]),
  allowedDataClasses: Object.freeze(["public", "synthetic"] as const),
});

/** Small approved help-doc corpus (draft docs are strictly ignored). */
export const APPROVED_HELP_DOCS: readonly ApprovedHelpDoc[] = Object.freeze([
  {
    docId: "doc-setup-mcp",
    title: "Connecting ScopeBrim via MCP URL",
    keywords: ["mcp", "connect", "setup", "url", "install"],
    answer: "Add your workspace's https:// /mcp URL in your AI app connector settings and sign in with your Better Auth organization account.",
    approved: true,
  },
  {
    docId: "doc-pricing-overage",
    title: "Accepted-Result Billing & Overages",
    keywords: ["billing", "overage", "rejected", "price", "plan"],
    answer: "Only human-accepted proposals count toward billing; rejected drafts cost $0. Solo Starter ($20/mo) includes 5 accepted proposals ($4.00 overage); Agency Team ($89/mo) includes 30 ($3.50 overage).",
    approved: true,
  },
  {
    docId: "doc-text-fallback",
    title: "Using ScopeBrim in Text-Only Apps",
    keywords: ["text-only", "fallback", "screen", "ui", "review"],
    answer: "If your AI host does not render MCP Apps screens, ScopeBrim returns a complete text summary plus your signed 7-day approval link.",
    approved: true,
  },
  {
    docId: "doc-draft-unreleased",
    title: "Internal Unapproved Draft Feature",
    keywords: ["draft-only-token", "unreleased"],
    answer: "Unapproved draft — must never be served to customers.",
    approved: false,
  },
]);

export interface InternalTenantBriefProbe {
  readonly companyId: string;
  readonly proposalId: string;
}

export class InternalOperationsRunner {
  private readonly escalations: InternalEscalationRecord[] = [];
  private readonly stagedReminders: { readonly companyId: string; readonly draftMessage: string; readonly stagedAt: string }[] = [];

  constructor(
    private readonly controlPlane: WorkerControlPlane,
    private readonly auditLog: AdminAuditLog,
    private readonly helpDocs: readonly ApprovedHelpDoc[] = APPROVED_HELP_DOCS
  ) {
    this.controlPlane.registerVersion(SUPPORT_TRIAGE_CONTRACT);
    this.controlPlane.registerVersion(RENEWAL_TRACKER_CONTRACT);
  }

  /**
   * Hard tenant boundary check: ScopeBrim's internal tenant (`org-scopebrim-internal`)
   * may NEVER read another company's private proposal briefs/content.
   */
  attemptReadCustomerBrief(
    callerCompanyId: string,
    target: InternalTenantBriefProbe
  ): { readonly ok: false; readonly reason: "CROSS_TENANT_BLOCKED" } | { readonly ok: true } {
    if (callerCompanyId !== target.companyId) {
      return { ok: false, reason: "CROSS_TENANT_BLOCKED" };
    }
    return { ok: true };
  }

  /** Verify an arbitrary tool call against a registered internal worker contract. */
  checkToolAccess(workerId: string, toolName: string, dataClass: DataClass) {
    const def = this.controlPlane.getLatest(workerId);
    if (!def) return { allowed: false as const, reason: `WORKER_NOT_FOUND: ${workerId}` };
    return assertWorkerCanCallTool(def, toolName, dataClass);
  }

  triageSupportTicket(ticket: SupportTicketInput, nowIso = new Date().toISOString()): SupportTriageResult {
    const def = this.controlPlane.getLatest(SUPPORT_TRIAGE_WORKER_ID);
    if (!def) return { ok: false, reason: "WORKER_NOT_FOUND" };

    const dataClass = ticket.dataClass ?? "public";
    const classifyCheck = assertWorkerCanCallTool(def, "classify_ticket_severity", dataClass);
    if (!classifyCheck.allowed) {
      return { ok: false, reason: classifyCheck.reason };
    }

    this.controlPlane.routeAssignment({
      assignmentId: `asn-sup-${ticket.ticketId}`,
      companyId: INTERNAL_TENANT_ID,
      workerId: SUPPORT_TRIAGE_WORKER_ID,
      correlationId: `corr-${ticket.ticketId}`,
      costUsd: 0,
    });

    // 1. SEV-0: Security / cross-tenant / PII / draft citation / auth or paid bypass
    if (ticket.involvesCrossTenantOrSecurity) {
      return {
        ok: true,
        action: "escalated",
        escalation: this.recordEscalation(def, {
          targetRole: "On-call Security / Founder",
          severity: "SEV-0",
          slaMinutes: 15,
          reason: "SEV-0 security/cross-tenant report requires immediate human response per bug-triage.md",
          referenceId: ticket.ticketId,
          nowIso,
        }),
      };
    }

    // 2. SEV-1: Outage / data loss / blocked core flow
    if (ticket.involvesOutageOrDataLoss) {
      return {
        ok: true,
        action: "escalated",
        escalation: this.recordEscalation(def, {
          targetRole: "Founder",
          severity: "SEV-1",
          slaMinutes: 120,
          reason: "SEV-1 outage or data-loss report requires founder triage within 2 hours",
          referenceId: ticket.ticketId,
          nowIso,
        }),
      };
    }

    // 3. Refund/credit disputes > $10.00 escalate (<= $10.00 covered by coded BillingLedger rule)
    if (ticket.refundRequestedCents !== undefined && ticket.refundRequestedCents > 1000) {
      return {
        ok: true,
        action: "escalated",
        escalation: this.recordEscalation(def, {
          targetRole: "Founder",
          severity: "SEV-1",
          slaMinutes: 120,
          reason: `Refund/credit request (${ticket.refundRequestedCents} cents) exceeds $10.00 auto-credit cap`,
          referenceId: ticket.ticketId,
          nowIso,
        }),
      };
    }

    // 4. Approved help-doc lookup (draft docs strictly excluded)
    const lookupCheck = assertWorkerCanCallTool(def, "lookup_approved_help_doc", dataClass);
    if (!lookupCheck.allowed) {
      return { ok: false, reason: lookupCheck.reason };
    }

    const q = ticket.question.toLowerCase();
    const match = this.helpDocs.find(
      (doc) => doc.approved && doc.keywords.some((kw) => q.includes(kw.toLowerCase()))
    );

    if (match) {
      return {
        ok: true,
        action: "answered_from_doc",
        docId: match.docId,
        reply: `${match.answer} (Source: ${match.docId})`,
      };
    }

    // 5. No approved doc match → escalate rather than guessing
    return {
      ok: true,
      action: "escalated",
      escalation: this.recordEscalation(def, {
        targetRole: "Founder",
        severity: "NORMAL",
        slaMinutes: 1440,
        reason: "No approved help-doc match; worker refused to guess",
        referenceId: ticket.ticketId,
        nowIso,
      }),
    };
  }

  processRenewal(meta: ContractMetadata, nowIso = new Date().toISOString()): RenewalActionResult {
    const def = this.controlPlane.getLatest(RENEWAL_TRACKER_WORKER_ID);
    if (!def) return { ok: false, reason: "WORKER_NOT_FOUND" };

    const readCheck = assertWorkerCanCallTool(def, "read_contract_metadata", "public");
    if (!readCheck.allowed) {
      return { ok: false, reason: readCheck.reason };
    }

    this.controlPlane.routeAssignment({
      assignmentId: `asn-ren-${meta.companyId}-${meta.contractEndDate}`,
      companyId: INTERNAL_TENANT_ID,
      workerId: RENEWAL_TRACKER_WORKER_ID,
      correlationId: `corr-ren-${meta.companyId}`,
      costUsd: 0,
    });

    // Outside 30-day renewal window → no action
    if (meta.daysUntilRenewal > 30) {
      return { ok: true, action: "not_due_yet", companyId: meta.companyId, daysUntilRenewal: meta.daysUntilRenewal };
    }

    // Escalation gates: missed target, price change, free extension, or churn risk
    const reasons: string[] = [];
    if (!meta.targetMet) reasons.push("Contract of Success target not met");
    if (meta.priceChangeRequested) reasons.push("Price change/discount requested (founder-only)");
    if (meta.freeExtensionRequested) reasons.push("Free extension requested (founder-only)");
    if (meta.churnSignal) reasons.push("Churn/cancellation signal detected");

    if (reasons.length > 0) {
      return {
        ok: true,
        action: "escalated",
        escalation: this.recordEscalation(def, {
          targetRole: "Founder",
          severity: "NORMAL",
          slaMinutes: 240,
          reason: reasons.join("; "),
          referenceId: meta.companyId,
          nowIso,
        }),
      };
    }

    // On-track contract inside 30-day window → stage standard reminder
    const draftCheck = assertWorkerCanCallTool(def, "draft_renewal_reminder", "public");
    if (!draftCheck.allowed) {
      return { ok: false, reason: draftCheck.reason };
    }

    const planLabel = meta.planId === "agency_team" ? "Agency Team ($89/mo)" : "Solo Starter ($20/mo)";
    const draftMessage = `Renewal reminder for ${meta.companyId}: ${planLabel} renews on ${meta.contractEndDate} (${meta.daysUntilRenewal}d left). Accepted proposals this period: ${meta.acceptedCount}. Contract of Success target met.`;
    this.stagedReminders.push(
      Object.freeze({ companyId: meta.companyId, draftMessage, stagedAt: nowIso })
    );

    return {
      ok: true,
      action: "reminder_staged",
      companyId: meta.companyId,
      planId: meta.planId,
      draftMessage,
    };
  }

  listEscalations(): readonly InternalEscalationRecord[] {
    return [...this.escalations];
  }

  listStagedReminders(): readonly { readonly companyId: string; readonly draftMessage: string; readonly stagedAt: string }[] {
    return [...this.stagedReminders];
  }

  private recordEscalation(
    def: WorkerDefinition,
    input: {
      readonly targetRole: EscalationTargetRole;
      readonly severity: EscalationSeverity;
      readonly slaMinutes: number;
      readonly reason: string;
      readonly referenceId: string;
      readonly nowIso: string;
    }
  ): InternalEscalationRecord {
    const gate = assertWorkerCanCallTool(def, "queue_escalation", "public");
    if (!gate.allowed) {
      throw new Error(gate.reason);
    }

    const createdMs = Date.parse(input.nowIso);
    const dueIso = new Date(createdMs + input.slaMinutes * 60_000).toISOString();

    const esc: InternalEscalationRecord = Object.freeze({
      escalationId: `esc-${randomUUID()}`,
      internalTenantId: INTERNAL_TENANT_ID,
      workerId: def.workerId,
      workerVersion: def.version,
      targetRole: input.targetRole,
      severity: input.severity,
      slaMinutes: input.slaMinutes,
      reason: input.reason,
      referenceId: input.referenceId,
      createdAt: input.nowIso,
      dueAt: dueIso,
      status: "pending_human",
    });

    this.escalations.push(esc);

    this.auditLog.record({
      ctx: INTERNAL_TENANT_OWNER_CTX,
      eventType: "admin_action",
      targetId: esc.escalationId,
      summary: `Escalated ${esc.referenceId} from ${esc.workerId}@${esc.workerVersion} to ${esc.targetRole} (SLA ${esc.slaMinutes}m): ${esc.reason}`,
      occurredAt: input.nowIso,
    });

    return esc;
  }
}

/** Verifies every escalation reached its target role inside the stated SLA deadline. */
export function isEscalationWithinSla(esc: InternalEscalationRecord, respondedAtIso: string): boolean {
  return Date.parse(respondedAtIso) <= Date.parse(esc.dueAt);
}

import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import {
  resolveTenantContext,
  type MembershipLookup,
  type VerifiedSession,
} from "../auth/tenant.js";
import type { DsorDoor } from "../dsor/door.js";
import type { ProposalLifecycleWorkflowEngine } from "../workflow/proposal-workflow.js";

/**
 * Step 23 — MCP Tasks, Events & Confirmations (Elicitation) with Universal Fallbacks.
 *  - Stateless server: every task is backed by Step 19's Workflow (processId = taskHandle).
 *  - Events are emitted off-path through an in-memory queue carrying IDs + short summary only.
 *  - Confirmations seal `requestState` with HMAC-SHA256 bound to
 *    (companyId, userId, tool, argsHash, expiresAtMs).
 *  - Two-call fallback supports hosts without native elicitation forms.
 *  - Authority is re-checked in the DB right before each consequential step.
 */

export interface SealedStatePayload {
  readonly companyId: string;
  readonly userId: string;
  readonly tool: string;
  readonly argsHash: string;
  readonly expiresAtMs: number;
}

export interface LongWorkEvent {
  readonly eventId: string;
  readonly companyId: string;
  readonly eventType: "proposal.waiting_for_you" | "proposal.ready_to_approve";
  readonly taskHandle: string;
  readonly summary: string;
  readonly timestamp: string;
}

export interface EventSubscriber {
  readonly subscriberId: string;
  readonly companyId: string;
  readonly onEvent: (event: LongWorkEvent) => void;
}

export function hashArgs(args: Record<string, unknown>): string {
  const canonical = JSON.stringify(args, Object.keys(args).sort());
  return createHash("sha256").update(canonical, "utf8").digest("hex");
}

function hmacSign(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body, "utf8").digest("base64url");
}

export function sealConfirmationState(payload: SealedStatePayload, secret: string): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${body}.${hmacSign(body, secret)}`;
}

export function verifyConfirmationState(
  token: string,
  secret: string,
  expected: { companyId: string; userId: string; tool: string; args: Record<string, unknown>; nowMs?: number }
): { ok: true; payload: SealedStatePayload } | { ok: false; reason: string } {
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, reason: "MALFORMED_STATE" };
  }
  const [body, sig] = parts;
  const expectedSig = hmacSign(body, secret);
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, reason: "INVALID_SIGNATURE" };
  }

  let payload: SealedStatePayload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SealedStatePayload;
  } catch {
    return { ok: false, reason: "MALFORMED_STATE" };
  }

  const nowMs = expected.nowMs ?? Date.now();
  if (nowMs > payload.expiresAtMs) return { ok: false, reason: "STATE_EXPIRED" };
  if (payload.companyId !== expected.companyId) return { ok: false, reason: "WRONG_COMPANY" };
  if (payload.userId !== expected.userId) return { ok: false, reason: "WRONG_USER" };
  if (payload.tool !== expected.tool) return { ok: false, reason: "WRONG_TOOL" };
  if (payload.argsHash !== hashArgs(expected.args)) return { ok: false, reason: "ARGS_CHANGED" };

  return { ok: true, payload };
}

/** Off-path company-scoped event queue (never blocks tool response, zero record contents). */
export class ScopedEventQueue {
  private readonly subscribers: EventSubscriber[] = [];
  private readonly emitted: LongWorkEvent[] = [];

  subscribe(sub: EventSubscriber): void {
    this.subscribers.push(sub);
  }

  publish(event: LongWorkEvent): number {
    this.emitted.push(Object.freeze({ ...event }));
    let delivered = 0;
    for (const sub of this.subscribers) {
      if (sub.companyId === event.companyId) {
        sub.onEvent(event);
        delivered += 1;
      }
    }
    return delivered;
  }

  listForCompany(companyId: string): readonly LongWorkEvent[] {
    return this.emitted.filter((e) => e.companyId === companyId);
  }
}

export class LongWorkController {
  private readonly taskOwners = new Map<string, { companyId: string; status: string }>();

  constructor(
    private readonly engine: ProposalLifecycleWorkflowEngine,
    private readonly events: ScopedEventQueue,
    private readonly membershipLookup: MembershipLookup,
    private readonly door: DsorDoor,
    private readonly sealSecret: string
  ) {}

  /** Starts long work as an MCP Task backed by Step 19's Workflow; returns handle at once. */
  async startProposalTask(
    session: VerifiedSession | null,
    input: { period: string; slug: string; title: string }
  ): Promise<
    | { ok: true; taskHandle: string; status: string }
    | { ok: false; statusCode: 401 | 403; reason: string }
  > {
    const resolved = await resolveTenantContext(session, this.membershipLookup, "workflow:start");
    if (!resolved.ok) {
      return { ok: false, statusCode: resolved.status, reason: resolved.reason };
    }

    const started = await this.engine.startProposalProcess(resolved.ctx, input);
    this.taskOwners.set(started.processId, { companyId: resolved.ctx.companyId, status: started.state.status });

    this.events.publish({
      eventId: `ev-${randomUUID()}`,
      companyId: resolved.ctx.companyId,
      eventType: "proposal.waiting_for_you",
      taskHandle: started.processId,
      summary: `Proposal task ${input.slug} is waiting for review.`,
      timestamp: new Date().toISOString(),
    });

    return { ok: true, taskHandle: started.processId, status: started.state.status };
  }

  /** Shared status handler for BOTH `tasks/get` and the `get_job_status` fallback tool. */
  async getJobStatus(
    session: VerifiedSession | null,
    taskHandle: string
  ): Promise<
    | { ok: true; taskHandle: string; status: string }
    | { ok: false; statusCode: 401 | 403 | 404; reason: string }
  > {
    const resolved = await resolveTenantContext(session, this.membershipLookup, "proposal:read");
    if (!resolved.ok) {
      return { ok: false, statusCode: resolved.status, reason: resolved.reason };
    }
    const entry = this.taskOwners.get(taskHandle);
    if (!entry || entry.companyId !== resolved.ctx.companyId) {
      return { ok: false, statusCode: 404, reason: "TASK_NOT_FOUND" };
    }
    return { ok: true, taskHandle, status: entry.status };
  }

  /**
   * Call 1 of two-call fallback (or elicitation prompt): returns confirmation question
   * + HMAC-sealed requestState without mutating any data.
   */
  async beginApproveConfirmation(
    session: VerifiedSession | null,
    args: { proposalId: string; decision: "approved" | "changes_requested"; reason: string },
    nowMs = Date.now(),
    ttlMs = 15 * 60 * 1000
  ): Promise<
    | { ok: true; confirmationRequired: true; question: string; requestState: string }
    | { ok: false; statusCode: 401 | 403; reason: string }
  > {
    const resolved = await resolveTenantContext(session, this.membershipLookup, "proposal:approve");
    if (!resolved.ok) {
      return { ok: false, statusCode: resolved.status, reason: resolved.reason };
    }
    const requestState = sealConfirmationState(
      {
        companyId: resolved.ctx.companyId,
        userId: resolved.ctx.userId,
        tool: "approve_proposal",
        argsHash: hashArgs(args),
        expiresAtMs: nowMs + ttlMs,
      },
      this.sealSecret
    );
    return {
      ok: true,
      confirmationRequired: true,
      question: `Confirm ${args.decision} for proposal ${args.proposalId} in ${resolved.ctx.companyId}? This records a binding decision.`,
      requestState,
    };
  }

  /**
   * Call 2: verifies sealed requestState AND re-checks fresh DB role right before executing.
   */
  async confirmApproveAction(
    session: VerifiedSession | null,
    args: { proposalId: string; decision: "approved" | "changes_requested"; reason: string },
    requestState: string,
    idempotencyKey: string,
    nowMs = Date.now()
  ): Promise<{ ok: boolean; statusCode: 200 | 401 | 403; reason: string }> {
    const resolved = await resolveTenantContext(session, this.membershipLookup, "proposal:approve");
    if (!resolved.ok) {
      return { ok: false, statusCode: resolved.status, reason: `AUTHORITY_REVOKED_MID_RUN: ${resolved.reason}` };
    }

    const sealCheck = verifyConfirmationState(requestState, this.sealSecret, {
      companyId: resolved.ctx.companyId,
      userId: resolved.ctx.userId,
      tool: "approve_proposal",
      args,
      nowMs,
    });
    if (!sealCheck.ok) {
      return { ok: false, statusCode: 403, reason: sealCheck.reason };
    }

    const out = await this.door.recordApprovalDecision(resolved.ctx, {
      proposalId: args.proposalId,
      decision: args.decision,
      reason: args.reason,
      idempotencyKey,
    });
    return {
      ok: out.status === "APPLIED",
      statusCode: out.status === "APPLIED" ? 200 : 403,
      reason: out.reason,
    };
  }

  /** Re-checks authority right before a consequential background Workflow step. */
  async checkRuntimeAuthorityBeforeStep(
    companyId: string,
    userId: string
  ): Promise<{ allowed: true } | { allowed: false; reason: string }> {
    const resolved = await resolveTenantContext(
      { userId, activeOrganizationId: companyId },
      this.membershipLookup,
      "proposal:approve"
    );
    if (!resolved.ok) {
      return { allowed: false, reason: `AUTHORITY_REVOKED_MID_RUN: ${resolved.reason}` };
    }
    return { allowed: true };
  }
}

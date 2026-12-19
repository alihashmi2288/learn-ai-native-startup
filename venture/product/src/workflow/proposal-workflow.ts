import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { TenantContext } from "../dsor/types.js";
import type { CaseFileStore } from "../ssor/case-file.js";

/**
 * Stable process ID built from company and period so starting twice finds the first.
 */
export function stableProcessId(companyId: string, period: string, slug = "default"): string {
  if (!companyId.trim() || !period.trim() || !slug.trim()) {
    throw new Error("INVALID_PROCESS_ID");
  }
  return `company:${companyId}:proposal:${period}:${slug}`;
}

export function signWebhookBody(rawBody: string, secret: string): string {
  return createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
}

export function verifyWebhookSignature(rawBody: string, headerSig: string, secret: string): boolean {
  const expected = signWebhookBody(rawBody, secret);
  const a = Buffer.from(headerSig, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export interface OutboxEvent {
  readonly eventId: string;
  readonly companyId: string;
  readonly processId: string;
  readonly eventType: string;
  readonly payload: Record<string, unknown>;
  readonly createdAt: string;
  readonly delivered: boolean;
}

export interface WorkflowRunState {
  readonly processId: string;
  readonly companyId: string;
  readonly period: string;
  status: "running" | "waiting_review" | "approved" | "rejected" | "timed_out_needs_escalation" | "completed";
  completedSteps: string[];
  attempts: Record<string, number>;
}

/**
 * WorkerCoordinatorDO — one coordinator per worker holding budget, per-company+period
 * locks, and a stop switch that halts new work while letting an active step finish.
 */
export class WorkerCoordinatorDO {
  private stopped = false;
  private remainingBudgetUsd: number;
  private readonly locks = new Set<string>();
  private inFlightStep: Promise<unknown> | null = null;

  constructor(initialBudgetUsd: number) {
    this.remainingBudgetUsd = initialBudgetUsd;
  }

  triggerStopSwitch(): void {
    this.stopped = true;
  }

  resumeStopSwitch(): void {
    this.stopped = false;
  }

  isStopped(): boolean {
    return this.stopped;
  }

  getRemainingBudgetUsd(): number {
    return this.remainingBudgetUsd;
  }

  private lockKey(companyId: string, period: string): string {
    return `${companyId}:${period}`;
  }

  async runGuardedStep<T>(
    companyId: string,
    period: string,
    estimatedCostUsd: number,
    fn: () => Promise<T>
  ): Promise<{ ok: true; value: T } | { ok: false; reason: "STOPPED" | "BUDGET_EXHAUSTED" | "LOCKED" }> {
    if (this.stopped) {
      return { ok: false, reason: "STOPPED" };
    }
    if (estimatedCostUsd > this.remainingBudgetUsd) {
      return { ok: false, reason: "BUDGET_EXHAUSTED" };
    }
    const key = this.lockKey(companyId, period);
    if (this.locks.has(key)) {
      return { ok: false, reason: "LOCKED" };
    }

    this.locks.add(key);
    this.remainingBudgetUsd = Number((this.remainingBudgetUsd - estimatedCostUsd).toFixed(6));
    const p = fn();
    this.inFlightStep = p;
    try {
      const value = await p;
      return { ok: true, value };
    } finally {
      this.locks.delete(key);
      if (this.inFlightStep === p) {
        this.inFlightStep = null;
      }
    }
  }

  async waitForInFlight(): Promise<void> {
    if (this.inFlightStep) {
      await this.inFlightStep;
    }
  }
}

/**
 * ProposalLifecycleWorkflowEngine — offline model of Cloudflare Workflows + Outbox +
 * Accept-Once Queue Consumer + Cron Trigger Fan-Out.
 */
export class ProposalLifecycleWorkflowEngine {
  private readonly instances = new Map<string, WorkflowRunState>();
  private readonly seenEventIds = new Set<string>();
  private readonly outbox: OutboxEvent[] = [];

  constructor(
    private readonly caseFiles: CaseFileStore,
    private readonly coordinator: WorkerCoordinatorDO,
    private readonly webhookSecret: string
  ) {}

  /**
   * Starts a Workflow by stable ID. Safe across restarts between "Workflow started"
   * and "start recorded" — second call returns the exact same instance!
   */
  async startProposalProcess(
    ctx: TenantContext,
    input: { period: string; slug: string; title: string; simulateCrashBeforeRecord?: boolean }
  ): Promise<{ processId: string; created: boolean; state: WorkflowRunState }> {
    const processId = stableProcessId(ctx.companyId, input.period, input.slug);
    const existing = this.instances.get(processId);
    if (existing) {
      if (existing.companyId !== ctx.companyId) {
        throw new Error("TENANT_MISMATCH");
      }
      return { processId, created: false, state: existing };
    }

    if (this.coordinator.isStopped()) {
      throw new Error("COORDINATOR_STOPPED");
    }

    const state: WorkflowRunState = {
      processId,
      companyId: ctx.companyId,
      period: input.period,
      status: "running",
      completedSteps: ["init_process"],
      attempts: { init_process: 1 },
    };
    this.instances.set(processId, state);

    // Transactional outbox record written alongside state transition
    this.outbox.push({
      eventId: `evt-${randomUUID()}`,
      companyId: ctx.companyId,
      processId,
      eventType: "proposal.process_started",
      payload: { period: input.period, slug: input.slug },
      createdAt: new Date().toISOString(),
      delivered: false,
    });

    this.caseFiles.openMatter(ctx, { matterId: processId, period: input.period, title: input.title });

    if (input.simulateCrashBeforeRecord) {
      throw new Error("SIMULATED_RESTART_BEFORE_START_RECORDED");
    }

    // Step 1: pause cleanly waiting for review event (no polling!)
    state.completedSteps.push("prepare_package", "wait_for_review");
    state.attempts["prepare_package"] = 1;
    state.status = "waiting_review";
    return { processId, created: true, state };
  }

  /**
   * Signed web-event endpoint with accept-once deduplication and tenant check.
   */
  async receiveWebEvent(input: {
    rawBody: string;
    signatureHeader: string;
    eventId: string;
    companyId: string;
    processId: string;
    eventType: "review.approved" | "review.rejected" | "review.timed_out";
  }): Promise<{ status: "ACCEPTED" | "DUPLICATE_IGNORED" | "DENIED"; reason: string }> {
    if (!verifyWebhookSignature(input.rawBody, input.signatureHeader, this.webhookSecret)) {
      return { status: "DENIED", reason: "INVALID_SIGNATURE" };
    }

    const instance = this.instances.get(input.processId);
    if (!instance) {
      return { status: "DENIED", reason: "PROCESS_NOT_FOUND" };
    }
    if (instance.companyId !== input.companyId) {
      return { status: "DENIED", reason: "TENANT_MISMATCH" };
    }

    if (this.seenEventIds.has(input.eventId)) {
      return { status: "DUPLICATE_IGNORED", reason: "EVENT_ALREADY_ACCEPTED" };
    }
    this.seenEventIds.add(input.eventId);

    if (input.eventType === "review.approved") {
      instance.status = "completed";
      instance.completedSteps.push("finalize_and_deliver");
    } else if (input.eventType === "review.rejected") {
      instance.status = "rejected";
      instance.completedSteps.push("record_rejection");
    } else {
      instance.status = "timed_out_needs_escalation";
      instance.completedSteps.push("escalate_timeout");
    }

    return { status: "ACCEPTED", reason: `Applied ${input.eventType}` };
  }

  /**
   * Cron Trigger fan-out: starts ONE Workflow per company with its own stable ID.
   */
  async runMonthlyCronFanOut(
    companies: readonly { ctx: TenantContext; period: string }[]
  ): Promise<readonly string[]> {
    const startedIds: string[] = [];
    for (const c of companies) {
      const res = await this.startProposalProcess(c.ctx, {
        period: c.period,
        slug: "monthly-digest",
        title: `Monthly proposal cycle (${c.period})`,
      });
      startedIds.push(res.processId);
    }
    return startedIds;
  }

  getInstanceCount(): number {
    return this.instances.size;
  }

  getOutboxEvents(companyId: string): readonly OutboxEvent[] {
    return this.outbox.filter((e) => e.companyId === companyId);
  }
}

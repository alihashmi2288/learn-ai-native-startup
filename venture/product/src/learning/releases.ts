import { createHash } from "node:crypto";

/**
 * Step 44 — Candidate States, Immutable Releases, Per-Company Canary,
 * Automatic/Manual Rollback & Per-Company Learning Budget with Stop Rules.
 */

export type CandidateState = "proposed" | "gated" | "approved" | "released" | "retired";

export interface ReleaseManifest {
  readonly releaseId: string;
  readonly companyId: string;
  readonly version: number;
  readonly previousReleaseId: string | null;
  readonly candidateIds: readonly string[];
  readonly gatedSummary: string;
  readonly evalGatePassed: boolean;
  readonly approvedBy: string;
  readonly privacyCanarySuitePassed: boolean;
  readonly createdAt: string;
}

export interface CanaryMetrics {
  readonly verifiedAutonomyRate: number; // 0..1
  readonly costPerJobUsd: number;
}

export interface RollbackEvent {
  readonly companyId: string;
  readonly fromReleaseId: string;
  readonly toReleaseId: string;
  readonly targetVersion: number;
  readonly mode: "automatic" | "manual";
  readonly reason: string;
  readonly triggerMetric?: string;
  readonly occurredAt: string;
}

export interface LearningBudgetState {
  readonly companyId: string;
  readonly monthlyCapUsd: number;
  readonly spentUsd: number;
  readonly consecutiveEmptyDreams: number;
}

export const MAX_CONSECUTIVE_EMPTY_DREAMS = 3;

export class ReleaseManager {
  private readonly releases = new Map<string, ReleaseManifest>();
  private readonly activeRelease = new Map<string, string>(); // companyId -> releaseId
  private readonly canaryConfig = new Map<string, { releaseId: string; share: number }>();
  public readonly rollbackHistory: RollbackEvent[] = [];

  /** Freezes a deep-frozen immutable release; refuses promotion if privacy canary OR Step 43 eval gate failed. */
  createImmutableRelease(input: {
    readonly releaseId: string;
    readonly companyId: string;
    readonly version: number;
    readonly candidateIds: readonly string[];
    readonly gatedSummary: string;
    readonly evalGatePassed: boolean;
    readonly approvedBy: string;
    readonly privacyCanarySuitePassed: boolean;
  }): { readonly ok: true; readonly release: ReleaseManifest } | { readonly ok: false; readonly reason: "PRIVACY_CANARY_FAILED" | "EVAL_GATE_FAILED" | "HUMAN_APPROVAL_REQUIRED" } {
    if (!input.privacyCanarySuitePassed) {
      return { ok: false, reason: "PRIVACY_CANARY_FAILED" };
    }
    if (!input.evalGatePassed) {
      return { ok: false, reason: "EVAL_GATE_FAILED" };
    }
    if (!input.approvedBy.trim()) {
      return { ok: false, reason: "HUMAN_APPROVAL_REQUIRED" };
    }
    const previousReleaseId = this.activeRelease.get(input.companyId) ?? null;
    const release: ReleaseManifest = Object.freeze({
      ...input,
      previousReleaseId,
      candidateIds: Object.freeze([...input.candidateIds]),
      createdAt: new Date().toISOString(),
    });
    this.releases.set(release.releaseId, release);
    if (!previousReleaseId) {
      this.activeRelease.set(input.companyId, release.releaseId);
    }
    return { ok: true, release };
  }

  /** Starts a canary strictly for that release's own company (default 10% share). */
  startCanary(companyId: string, candidateReleaseId: string, share = 0.1): void {
    const rel = this.releases.get(candidateReleaseId);
    if (!rel || rel.companyId !== companyId) {
      throw new Error("CROSS_COMPANY_RELEASE_FORBIDDEN");
    }
    if (share <= 0 || share > 1) throw new Error("INVALID_CANARY_SHARE");
    this.canaryConfig.set(companyId, { releaseId: candidateReleaseId, share });
  }

  /** Deterministic hash bucket (~1 in 10 at share=0.10) scoped strictly to `companyId`. */
  pickReleaseForAssignment(companyId: string, assignmentId: string): string {
    const active = this.activeRelease.get(companyId);
    if (!active) throw new Error("NO_ACTIVE_RELEASE");
    const canary = this.canaryConfig.get(companyId);
    if (!canary) return active;

    const digest = createHash("sha256").update(`${companyId}:${assignmentId}`).digest();
    const bucket = (digest.readUInt32BE(0) % 1000) / 1000;
    return bucket < canary.share ? canary.releaseId : active;
  }

  /** Rolls back automatically if canary autonomy drops or cost per job worsens. */
  evaluateCanary(
    companyId: string,
    baseline: CanaryMetrics,
    canary: CanaryMetrics
  ): { readonly action: "PROMOTE" | "ROLLBACK"; readonly activeReleaseId: string } {
    const cfg = this.canaryConfig.get(companyId);
    const currentId = this.activeRelease.get(companyId);
    if (!cfg || !currentId) throw new Error("NO_CANARY_ACTIVE");

    if (
      canary.verifiedAutonomyRate < baseline.verifiedAutonomyRate ||
      canary.costPerJobUsd > baseline.costPerJobUsd
    ) {
      const prev = this.releases.get(currentId);
      this.rollbackHistory.push({
        companyId,
        fromReleaseId: cfg.releaseId,
        toReleaseId: currentId,
        targetVersion: prev?.version ?? 0,
        mode: "automatic",
        reason: `Canary regressed (autonomy ${canary.verifiedAutonomyRate} vs ${baseline.verifiedAutonomyRate}, cost ${canary.costPerJobUsd} vs ${baseline.costPerJobUsd})`,
        triggerMetric:
          canary.verifiedAutonomyRate < baseline.verifiedAutonomyRate
            ? "verifiedAutonomyRate"
            : "costPerJobUsd",
        occurredAt: new Date().toISOString(),
      });
      this.canaryConfig.delete(companyId);
      return { action: "ROLLBACK", activeReleaseId: currentId };
    }

    this.activeRelease.set(companyId, cfg.releaseId);
    this.canaryConfig.delete(companyId);
    return { action: "PROMOTE", activeReleaseId: cfg.releaseId };
  }

  /** One-command manual rollback to `previousReleaseId`. */
  manualRollback(companyId: string, reason: string): { readonly ok: true; readonly activeReleaseId: string } | { readonly ok: false; readonly reason: "NO_PREVIOUS_RELEASE" } {
    const currentId = this.activeRelease.get(companyId);
    const current = currentId ? this.releases.get(currentId) : undefined;
    if (!current || !current.previousReleaseId) {
      return { ok: false, reason: "NO_PREVIOUS_RELEASE" };
    }
    this.activeRelease.set(companyId, current.previousReleaseId);
    this.canaryConfig.delete(companyId);
    const prev = this.releases.get(current.previousReleaseId);
    this.rollbackHistory.push({
      companyId,
      fromReleaseId: current.releaseId,
      toReleaseId: current.previousReleaseId,
      targetVersion: prev?.version ?? 0,
      mode: "manual",
      reason,
      occurredAt: new Date().toISOString(),
    });
    return { ok: true, activeReleaseId: current.previousReleaseId };
  }

  getActiveReleaseId(companyId: string): string | undefined {
    return this.activeRelease.get(companyId);
  }
}

export class LearningBudgetTracker {
  private readonly state = new Map<string, LearningBudgetState>();

  init(companyId: string, monthlyCapUsd: number): void {
    this.state.set(companyId, {
      companyId,
      monthlyCapUsd,
      spentUsd: 0,
      consecutiveEmptyDreams: 0,
    });
  }

  canDream(companyId: string): { readonly allowed: true } | { readonly allowed: false; readonly reason: "BUDGET_EXHAUSTED" | "CONSECUTIVE_EMPTY_DREAMS_STOP" } {
    const s = this.state.get(companyId);
    if (!s) return { allowed: false, reason: "BUDGET_EXHAUSTED" };
    if (s.spentUsd >= s.monthlyCapUsd) return { allowed: false, reason: "BUDGET_EXHAUSTED" };
    if (s.consecutiveEmptyDreams >= MAX_CONSECUTIVE_EMPTY_DREAMS) {
      return { allowed: false, reason: "CONSECUTIVE_EMPTY_DREAMS_STOP" };
    }
    return { allowed: true };
  }

  recordDreamRun(companyId: string, costUsd: number, passingCandidates: number): void {
    const s = this.state.get(companyId);
    if (!s) throw new Error("BUDGET_NOT_INITIALIZED");
    this.state.set(companyId, {
      ...s,
      spentUsd: Number((s.spentUsd + costUsd).toFixed(4)),
      consecutiveEmptyDreams: passingCandidates > 0 ? 0 : s.consecutiveEmptyDreams + 1,
    });
  }
}

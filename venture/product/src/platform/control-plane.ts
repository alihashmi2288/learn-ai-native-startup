/**
 * Step 29 — Control Plane, Data-Class Model Router, Role Contracts & Context Planner.
 * Strict TypeScript (no unsafe type-erasure casts; enforced by CLAUDE.md D-07 & CI).
 */

export type DataClass = "public" | "synthetic" | "customer-brief" | "personal";
export type WorkerLifecycle = "active" | "suspended" | "retired";
export type ActivityKind = "risk_triage" | "quote_math_prep" | "proposal_draft";

export interface WorkerDefinition {
  readonly workerId: string;
  readonly version: string;
  readonly lifecycle: WorkerLifecycle;
  readonly allowedTools: readonly string[];
  readonly allowedDataClasses: readonly DataClass[];
}

export interface ModelRegistryEntry {
  readonly modelId: string;
  readonly provider: "gemini-free" | "gemini-paid" | "workers-ai-open";
  readonly pricePerMillionInUsd: number;
  readonly pricePerMillionOutUsd: number;
  readonly allowedDataClasses: readonly DataClass[];
  readonly healthy: boolean;
}

export interface AssignmentRecord {
  readonly assignmentId: string;
  readonly companyId: string;
  readonly workerId: string;
  readonly workerVersion: string;
  readonly correlationId: string;
  readonly costUsd: number;
}

export class WorkerControlPlane {
  private readonly definitions = new Map<string, WorkerDefinition[]>();
  private readonly assignments: AssignmentRecord[] = [];

  registerVersion(def: WorkerDefinition): void {
    const existing = this.definitions.get(def.workerId) ?? [];
    // Keep ALL previous versions so assignments know which exact version ran
    existing.push(Object.freeze({ ...def }));
    this.definitions.set(def.workerId, existing);
  }

  getLatest(workerId: string): WorkerDefinition | null {
    const list = this.definitions.get(workerId);
    return list && list.length > 0 ? list[list.length - 1]! : null;
  }

  setLifecycle(workerId: string, lifecycle: WorkerLifecycle): void {
    const latest = this.getLatest(workerId);
    if (!latest) throw new Error("WORKER_NOT_FOUND");
    this.registerVersion({ ...latest, lifecycle });
  }

  routeAssignment(input: {
    assignmentId: string;
    companyId: string;
    workerId: string;
    correlationId: string;
    costUsd: number;
  }): { ok: true; record: AssignmentRecord } | { ok: false; reason: "WORKER_NOT_FOUND" | "WORKER_NOT_ACTIVE" } {
    const latest = this.getLatest(input.workerId);
    if (!latest) return { ok: false, reason: "WORKER_NOT_FOUND" };
    if (latest.lifecycle !== "active") return { ok: false, reason: "WORKER_NOT_ACTIVE" };

    const record: AssignmentRecord = Object.freeze({
      assignmentId: input.assignmentId,
      companyId: input.companyId,
      workerId: latest.workerId,
      workerVersion: latest.version,
      correlationId: input.correlationId,
      costUsd: input.costUsd,
    });
    this.assignments.push(record);
    return { ok: true, record };
  }

  getVersionHistory(workerId: string): readonly WorkerDefinition[] {
    return [...(this.definitions.get(workerId) ?? [])];
  }

  listAssignmentsForCompany(companyId: string): readonly AssignmentRecord[] {
    return this.assignments.filter((a) => a.companyId === companyId);
  }
}

/**
 * Enforces worker role contract in code on EVERY tool call and Workflow start.
 */
export function assertWorkerCanCallTool(
  def: WorkerDefinition,
  toolName: string,
  dataClass: DataClass
): { allowed: true } | { allowed: false; reason: string } {
  if (def.lifecycle !== "active") {
    return { allowed: false, reason: `WORKER_NOT_ACTIVE: ${def.workerId}` };
  }
  if (!def.allowedTools.includes(toolName)) {
    return { allowed: false, reason: `TOOL_NOT_IN_CONTRACT: ${def.workerId} cannot call ${toolName}` };
  }
  if (!def.allowedDataClasses.includes(dataClass)) {
    return { allowed: false, reason: `DATA_CLASS_NOT_ALLOWED: ${def.workerId} cannot process ${dataClass}` };
  }
  return { allowed: true };
}

/**
 * Data-class-aware model router through Cloudflare AI Gateway.
 * NEVER falls back to a model whose allowedDataClasses forbids the request's class.
 */
export function routeModel(
  registry: readonly ModelRegistryEntry[],
  req: { activity: ActivityKind; dataClass: DataClass }
): { ok: true; model: ModelRegistryEntry; fallbackUsed: boolean } | { ok: false; reason: "NO_COMPLIANT_MODEL" } {
  const compliant = registry.filter((m) => m.allowedDataClasses.includes(req.dataClass));
  const healthy = compliant.filter((m) => m.healthy);
  if (healthy.length === 0) {
    return { ok: false, reason: "NO_COMPLIANT_MODEL" };
  }
  // Pick cheapest compliant healthy model
  const sorted = [...healthy].sort((a, b) => a.pricePerMillionInUsd - b.pricePerMillionInUsd);
  const chosen = sorted[0]!;
  const fallbackUsed = compliant[0]?.modelId !== chosen.modelId;
  return { ok: true, model: chosen, fallbackUsed };
}

/**
 * Context planner enforcing a hard token budget per assignment.
 */
export function planContextBudget(input: {
  instructions: string;
  memory: string;
  caseSummary: string;
  maxTokens: number;
}): { context: string; estimatedTokens: number; truncated: boolean } {
  const estimate = (s: string) => Math.ceil(s.length / 4);
  const joined = [input.instructions, input.memory, input.caseSummary].filter(Boolean).join("\n\n");
  if (estimate(joined) <= input.maxTokens) {
    return { context: joined, estimatedTokens: estimate(joined), truncated: false };
  }
  const maxChars = input.maxTokens * 4;
  const sliced = joined.slice(0, maxChars);
  return { context: sliced, estimatedTokens: input.maxTokens, truncated: true };
}

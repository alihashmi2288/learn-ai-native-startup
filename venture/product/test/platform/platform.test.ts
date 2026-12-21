import { describe, expect, it } from "vitest";
import { ApiKeyManager, generateOpenApiFromTools, signApiWebhook, verifyApiWebhook } from "../../src/api/public-api.js";
import {
  WorkerControlPlane,
  assertWorkerCanCallTool,
  planContextBudget,
  routeModel,
  type ModelRegistryEntry,
} from "../../src/platform/control-plane.js";
import { TOOL_REGISTRY } from "../../src/tools/registry.js";

const MODELS: readonly ModelRegistryEntry[] = [
  {
    modelId: "gemini-3.5-flash-lite",
    provider: "gemini-free",
    pricePerMillionInUsd: 0,
    pricePerMillionOutUsd: 0,
    allowedDataClasses: ["public", "synthetic"],
    healthy: true,
  },
  {
    modelId: "gemini-paid-tier",
    provider: "gemini-paid",
    pricePerMillionInUsd: 0.3,
    pricePerMillionOutUsd: 1.2,
    allowedDataClasses: ["public", "synthetic", "customer-brief", "personal"],
    healthy: false, // Simulate outage to prove fallback respects data class!
  },
];

describe("Step 29 — Control Plane, Model Router, Context Planner & Public API", () => {
  it("keeps worker version history and refuses assignments to suspended workers", () => {
    const cp = new WorkerControlPlane();
    cp.registerVersion({
      workerId: "proposal-worker",
      version: "1.0.0",
      lifecycle: "active",
      allowedTools: ["calculate_scope_quote", "record_brief_proposal"],
      allowedDataClasses: ["synthetic", "customer-brief"],
    });
    cp.setLifecycle("proposal-worker", "suspended");

    const blocked = cp.routeAssignment({
      assignmentId: "a-1",
      companyId: "company-a",
      workerId: "proposal-worker",
      correlationId: "corr-1",
      costUsd: 0.01,
    });
    expect(blocked).toEqual({ ok: false, reason: "WORKER_NOT_ACTIVE" });
    expect(cp.getVersionHistory("proposal-worker").length).toBe(2);
  });

  it("refuses falling back to a model whose allowedDataClasses forbids the request", () => {
    // customer-brief must NEVER fall back to gemini-free when gemini-paid is down!
    const route = routeModel(MODELS, { activity: "proposal_draft", dataClass: "customer-brief" });
    expect(route).toEqual({ ok: false, reason: "NO_COMPLIANT_MODEL" });

    // synthetic data CAN use gemini-free
    const syn = routeModel(MODELS, { activity: "risk_triage", dataClass: "synthetic" });
    expect(syn.ok).toBe(true);
    if (syn.ok) expect(syn.model.modelId).toBe("gemini-3.5-flash-lite");
  });

  it("enforces role contract in code and caps context budget", () => {
    const def = {
      workerId: "triage-worker",
      version: "1.0.0",
      lifecycle: "active" as const,
      allowedTools: ["triage_scope", "list_proposals"],
      allowedDataClasses: ["synthetic" as const],
    };
    expect(assertWorkerCanCallTool(def, "record_brief_proposal", "synthetic").allowed).toBe(false);
    expect(assertWorkerCanCallTool(def, "triage_scope", "personal").allowed).toBe(false);
    expect(assertWorkerCanCallTool(def, "triage_scope", "synthetic").allowed).toBe(true);

    const planned = planContextBudget({
      instructions: "A".repeat(400),
      memory: "B".repeat(400),
      caseSummary: "C".repeat(400),
      maxTokens: 100,
    });
    expect(planned.truncated).toBe(true);
    expect(planned.estimatedTokens).toBe(100);
  });

  it("Public API keys are hashed, scoped, rate-limited, tenant-walled, and revocable; webhooks signed", () => {
    const mgr = new ApiKeyManager();
    const { rawKey, stored } = mgr.issueKey({
      keyId: "key-a1",
      companyId: "company-a",
      name: "Agency CI",
      scopes: ["proposal:read"],
      rateLimitPerMin: 2,
    });
    expect(stored.keyHash).not.toContain(rawKey);

    const cross = mgr.authorizeRequest(rawKey, "proposal:read", "company-b");
    expect(!cross.ok && cross.statusCode).toBe(403);
    const scope = mgr.authorizeRequest(rawKey, "proposal:draft");
    expect(!scope.ok && scope.statusCode).toBe(403);
    expect(mgr.authorizeRequest(rawKey, "proposal:read").ok).toBe(true);
    expect(mgr.authorizeRequest(rawKey, "proposal:read").ok).toBe(true);
    const rate = mgr.authorizeRequest(rawKey, "proposal:read");
    expect(!rate.ok && rate.statusCode).toBe(429);

    expect(mgr.revokeKey("company-a", "key-a1")).toBe(true);
    const revoked = mgr.authorizeRequest(rawKey, "proposal:read");
    expect(!revoked.ok && revoked.statusCode).toBe(401);

    const body = JSON.stringify({ event: "proposal.ready_to_approve" });
    const sig = signApiWebhook(body, "test-secret");
    expect(verifyApiWebhook(body, sig, "test-secret")).toBe(true);
    expect(verifyApiWebhook(body, "bad-sig", "test-secret")).toBe(false);
  });

  it("generates OpenAPI 3.1 directly from the shared TOOL_REGISTRY", () => {
    const spec = generateOpenApiFromTools();
    expect(spec.openapi).toBe("3.1.0");
    for (const tool of TOOL_REGISTRY) {
      expect(spec.paths[`/api/v1/tools/${tool.name}`]).toBeDefined();
    }
  });
});

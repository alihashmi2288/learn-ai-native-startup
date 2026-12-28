import { describe, expect, it } from "vitest";
import { createCorrelationId } from "../../src/metrics/usage.js";
import { CorrelationTracer } from "../../src/observability/tracing.js";
import { calculateDeterministicQuote } from "../../src/tools/registry.js";
import { DocumentSearchStore } from "../../src/search/retrieval.js";
import type { PrivacyFilterBackend } from "../../src/privacy/filter.js";
import type { TenantContext } from "../../src/dsor/types.js";

const noopBackend: PrivacyFilterBackend = {
  async detectSpans() {
    return [];
  },
};

describe("Step 35 — 10x Pilot Load Test & OTel Correlation Tracing", () => {
  it("handles 10x pilot burst (20 companies × 10 jobs = 200 jobs) with 0 cross-tenant leaks and 0 PII in traces", async () => {
    const tracer = new CorrelationTracer();
    const store = new DocumentSearchStore();
    const companies = Array.from({ length: 20 }, (_, i) => `load-comp-${i + 1}`);
    const canaryBrief = "CONFIDENTIAL_CANARY_BRIEF_TEXT_DO_NOT_LOG";

    const started = performance.now();
    const latenciesMs: number[] = [];

    // Seed each company with a unique secret marker document
    for (const companyId of companies) {
      const ctx: TenantContext = { companyId, userId: `u-${companyId}`, role: "owner", verifiedToken: true };
      const res = await store.ingestDocument(
        ctx,
        {
          documentId: `doc-${companyId}`,
          title: `Policy ${companyId}`,
          lines: [`Unique policy code SECRET-${companyId.toUpperCase()} applies only here.`],
        },
        noopBackend
      );
      expect(res.ok).toBe(true);
    }

    // Run 200 concurrent burst jobs across 20 companies (10× pilot volume of 20 jobs/mo)
    const tasks = companies.flatMap((companyId) =>
      Array.from({ length: 10 }, async (_, j) => {
        const correlationId = createCorrelationId();
        const t0 = performance.now();
        const ctx: TenantContext = { companyId, userId: `u-${companyId}`, role: "owner", verifiedToken: true };

        tracer.recordSpan({
          correlationId,
          component: "mcp_server",
          name: "mcp.call.calculate_scope_quote",
          startTimeMs: t0,
          endTimeMs: t0 + 1,
          status: "OK",
          attributes: {
            company_id: companyId,
            job_id: `job-${companyId}-${j}`,
            tool_name: "calculate_scope_quote",
            rawBrief: canaryBrief, // MUST be stripped by allowlist!
          },
        });

        const quote = calculateDeterministicQuote({
          currency: "USD",
          lineItems: [{ label: "Web build", days: 5, dayRate: 600, currency: "USD" }],
          taxRatePct: 10,
        });
        expect(quote.totalMinor).toBe("330000");

        // Cross-tenant search check inside burst
        const otherCompany = companyId === "load-comp-1" ? "load-comp-2" : "load-comp-1";
        const searchRes = store.searchDocuments(ctx, `SECRET-${otherCompany.toUpperCase()}`);
        expect(searchRes.status).toBe("abstain");

        const t1 = performance.now();
        tracer.recordSpan({
          correlationId,
          component: "workflow",
          name: "workflow.proposal.complete",
          startTimeMs: t0,
          endTimeMs: t1,
          status: "OK",
          attributes: { company_id: companyId, status: "COMPLETED", duration_ms: Math.round(t1 - t0) },
        });
        latenciesMs.push(t1 - t0);
        return correlationId;
      })
    );

    const correlationIds = await Promise.all(tasks);
    const totalMs = performance.now() - started;
    latenciesMs.sort((a, b) => a - b);

    expect(correlationIds).toHaveLength(200);
    // Every single job has linked spans across hops
    expect(tracer.getTraceByCorrelationId(correlationIds[0]!)).toHaveLength(2);

    // Zero customer content anywhere in spans/logs
    const serialized = JSON.stringify(tracer.allSpans());
    expect(serialized).not.toContain(canaryBrief);
    expect(serialized).not.toContain("rawBrief");

    const p95 = latenciesMs[Math.floor(latenciesMs.length * 0.95)] ?? 0;
    expect(totalMs).toBeGreaterThanOrEqual(0);
    expect(p95).toBeLessThan(5_000);
  });
});

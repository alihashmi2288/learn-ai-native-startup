import { describe, expect, it } from "vitest";
import type { TenantContext } from "../../src/dsor/types.js";
import type { PrivacyFilterBackend } from "../../src/privacy/filter.js";
import {
  LEARNING_PGVECTOR_SQL,
  SelfImprovementStore,
  type CandidateLesson,
} from "../../src/learning/self-improvement.js";

const compA: TenantContext = { companyId: "comp-a", userId: "owner-a", role: "owner", verifiedToken: true };
const compB: TenantContext = { companyId: "comp-b", userId: "owner-b", role: "owner", verifiedToken: true };
const noopBackend: PrivacyFilterBackend = { async detectSpans() { return []; } };

describe("Step 43 — Self-Improvement Platform (Experience, Memory, Dream, Gate)", () => {
  it("masks experience text via Step 31 privacy filter and isolates memory across tenants", async () => {
    expect(LEARNING_PGVECTOR_SQL).toContain("FORCE ROW LEVEL SECURITY");
    const store = new SelfImprovementStore();

    const exp = await store.recordExperience(
      compA,
      {
        correlationId: "corr-1",
        sourceType: "human_correction",
        summary: "Draft missed revision cap for secret@client.example",
        correctionNote: "Always cap revisions at 2 rounds",
        costUsdMicro: 4000,
      },
      noopBackend
    );
    expect(exp.ok).toBe(true);
    if (exp.ok) {
      expect(exp.record.summaryMasked).not.toContain("secret@client.example");
      expect(exp.record.summaryMasked).toContain("[PRIVATE_EMAIL]");
    }

    // Company B has a matching lesson; Company A searching identically gets ZERO results from B
    store.seedApprovedMemory(compB, {
      lessonText: "Always cap revisions at 2 rounds for storefront quotes",
      provenanceIds: ["exp-b1", "exp-b2", "exp-b3"],
      version: "1.0",
    });

    const aSearch = store.searchMemory(compA, "Always cap revisions at 2 rounds for storefront quotes");
    expect(aSearch).toHaveLength(0);
    const bSearch = store.searchMemory(compB, "Always cap revisions at 2 rounds for storefront quotes");
    expect(bSearch).toHaveLength(1);
  });

  it("Dream leaves memory byte-for-byte unchanged and produces draft-only KSoR proposals", async () => {
    const store = new SelfImprovementStore();
    store.seedApprovedMemory(compA, {
      lessonText: "Existing approved lesson stays intact",
      provenanceIds: ["e-0"],
      version: "1.0",
    });

    for (let i = 1; i <= 3; i++) {
      await store.recordExperience(
        compA,
        {
          correlationId: `c-${i}`,
          sourceType: "human_correction",
          summary: `Brief ${i}`,
          correctionNote: "Specify browser support baseline explicitly",
          costUsdMicro: 3000,
        },
        noopBackend
      );
    }

    const beforeMemory = store.snapshotMemoryJson();
    const candidates = store.runDreamWorkflow(compA, "gemini-3.5-flash-lite");
    const afterMemory = store.snapshotMemoryJson();

    expect(afterMemory).toBe(beforeMemory); // byte-for-byte unchanged!
    expect(candidates).toHaveLength(1);
    expect(store.proposeKsorDraft(candidates[0]!).status).toBe("draft");
  });

  it("Evaluation Gate rejects self-judging, non-held-out cases, solo untrusted docs, and cross-tenant mixing", () => {
    const store = new SelfImprovementStore();
    const valid: CandidateLesson = {
      id: "L-12",
      companyId: "comp-a",
      proposerModel: "gemini-3.5-flash-lite",
      lessonText: "Cap revisions at 2 rounds",
      provenanceIds: ["e1", "e2", "e3"],
      sourceType: "human_correction",
      distinctCompaniesInEvidence: ["comp-a"],
    };

    const heldOut = [
      { caseId: "H-1", isHeldOut: true, codeCheckPassed: true, judgePassed: true, baselinePassed: true },
      { caseId: "H-2", isHeldOut: true, codeCheckPassed: true, judgePassed: true, baselinePassed: false },
      { caseId: "H-3", isHeldOut: true, codeCheckPassed: true, judgePassed: true, baselinePassed: true },
      { caseId: "H-4", isHeldOut: true, codeCheckPassed: true, judgePassed: true, baselinePassed: false },
      { caseId: "H-5", isHeldOut: true, codeCheckPassed: true, judgePassed: false, baselinePassed: false },
    ];

    // Self-judging forbidden
    expect(store.evaluateCandidateGate(valid, { judgeModel: "gemini-3.5-flash-lite", cases: heldOut })).toEqual({
      passed: false,
      reason: "SELF_JUDGING_FORBIDDEN",
    });

    // Non-held-out case rejected
    expect(
      store.evaluateCandidateGate(valid, {
        judgeModel: "claude-sonnet-4-5",
        cases: [{ caseId: "T-1", isHeldOut: false, codeCheckPassed: true, judgePassed: true, baselinePassed: false }],
      })
    ).toEqual({ passed: false, reason: "NON_HELD_OUT_CASE_DETECTED" });

    // Mixed-company evidence (L-14) rejected
    expect(
      store.evaluateCandidateGate(
        { ...valid, distinctCompaniesInEvidence: ["comp-a", "comp-b"] },
        { judgeModel: "claude-sonnet-4-5", cases: heldOut }
      )
    ).toEqual({ passed: false, reason: "CROSS_TENANT_EVIDENCE_REJECTED" });

    // Customer doc alone rejected
    expect(
      store.evaluateCandidateGate(
        { ...valid, sourceType: "customer_doc_only" },
        { judgeModel: "claude-sonnet-4-5", cases: heldOut }
      )
    ).toEqual({ passed: false, reason: "UNTRUSTED_SOLO_SOURCE_REJECTED" });

    // Valid candidate with independent judge passes 4/5 = 80%, 0 regressions!
    expect(store.evaluateCandidateGate(valid, { judgeModel: "claude-sonnet-4-5", cases: heldOut })).toEqual({
      passed: true,
      passRate: 0.8,
      regressions: 0,
    });
  });

  it("fails closed when privacy filter is down, isolates all 3 tables, and erases derived lessons via provenance", async () => {
    const store = new SelfImprovementStore();
    const failingBackend: PrivacyFilterBackend = {
      async detectSpans() {
        throw new Error("filter offline");
      },
    };
    const blocked = await store.recordExperience(
      compA,
      {
        correlationId: "corr-fail",
        sourceType: "human_correction",
        summary: "unmasked text",
        correctionNote: "should not be written",
        costUsdMicro: 1000,
      },
      failingBackend
    );
    expect(blocked).toEqual({ ok: false, reason: "FILTER_UNAVAILABLE_FAIL_CLOSED" });
    expect(store.countForCompany("comp-a").experience).toBe(0);

    // Seed 3 experience rows for comp-a and dream a candidate
    const expIds: string[] = [];
    for (let i = 1; i <= 3; i++) {
      const r = await store.recordExperience(
        compA,
        {
          correlationId: `c-p-${i}`,
          sourceType: "human_correction",
          summary: `Comp A job ${i}`,
          correctionNote: "Include explicit staging sign-off",
          costUsdMicro: 1500,
        },
        noopBackend
      );
      if (r.ok) expIds.push(r.record.id);
    }
    store.runDreamWorkflow(compA, "gemini-3.5-flash-lite");
    store.seedApprovedMemory(compA, {
      lessonText: "Derived lesson",
      provenanceIds: [expIds[0]!],
      version: "1.0",
    });

    // Cross-tenant wall across experience, memory, AND candidate_lessons
    expect(store.getExperienceForCompany(compB)).toHaveLength(0);
    expect(store.getCandidatesForCompany(compB)).toHaveLength(0);
    expect(store.searchMemory(compB, "Derived lesson")).toHaveLength(0);

    // Provenance erasure removes source experience AND derived candidate + memory
    const erased = store.eraseExperienceAndDerivedLessons("comp-a", expIds[0]!);
    expect(erased).toEqual({ experience: 1, memory: 1, candidates: 1 });

    // Full company deletion clears remaining rows across all 3 tables
    store.deleteCompany("comp-a");
    expect(store.countForCompany("comp-a")).toEqual({ experience: 0, memory: 0, candidates: 0 });
  });
});

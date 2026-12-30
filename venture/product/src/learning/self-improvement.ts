import { randomUUID } from "node:crypto";
import type { TenantContext } from "../dsor/types.js";
import { maskTextFailClosed, type PrivacyFilterBackend } from "../privacy/filter.js";
import { cosineSimilarity, embedTextOffline } from "../search/retrieval.js";

/**
 * Step 43 — Self-Improvement Platform:
 *   1. `experience` (masked via Step 31 privacy filter before storing)
 *   2. `memory` (Neon pgvector under FORCE RLS — company filter BEFORE similarity)
 *   3. `Dream` Workflow (writes ONLY `candidates`, NEVER touches `memory`!)
 *   4. Evaluation Gate (held-out cases only, code checks first, judge !== proposer)
 */

export const LEARNING_PGVECTOR_SQL = `
CREATE TABLE IF NOT EXISTS experience (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  correlation_id TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('human_correction', 'customer_doc_only', 'supplier_text_only')),
  summary_masked TEXT NOT NULL,
  correction_note_masked TEXT NOT NULL,
  cost_usd_micro INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS memory (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN ('company')),
  lesson_text TEXT NOT NULL,
  provenance_ids TEXT[] NOT NULL,
  version TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('approved', 'retired')),
  embedding vector(1024) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS candidate_lessons (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  proposer_model TEXT NOT NULL,
  lesson_text TEXT NOT NULL,
  provenance_ids TEXT[] NOT NULL,
  source_type TEXT NOT NULL,
  gate_status TEXT NOT NULL CHECK (gate_status IN ('pending', 'passed', 'failed', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE experience ENABLE ROW LEVEL SECURITY;
ALTER TABLE experience FORCE ROW LEVEL SECURITY;
CREATE POLICY experience_isolation ON experience
  USING (company_id = current_setting('app.company_id', true));

ALTER TABLE memory ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory FORCE ROW LEVEL SECURITY;
CREATE POLICY memory_isolation ON memory
  USING (company_id = current_setting('app.company_id', true));

ALTER TABLE candidate_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_lessons FORCE ROW LEVEL SECURITY;
CREATE POLICY candidates_isolation ON candidate_lessons
  USING (company_id = current_setting('app.company_id', true));
`.trim();

export type ExperienceSourceType = "human_correction" | "customer_doc_only" | "supplier_text_only";

export interface ExperienceRecord {
  readonly id: string;
  readonly companyId: string;
  readonly correlationId: string;
  readonly sourceType: ExperienceSourceType;
  readonly summaryMasked: string;
  readonly correctionNoteMasked: string;
  readonly costUsdMicro: number;
  readonly createdAt: string;
}

export interface MemoryRecord {
  readonly id: string;
  readonly companyId: string;
  readonly scope: "company";
  readonly lessonText: string;
  readonly provenanceIds: readonly string[];
  readonly version: string;
  readonly status: "approved";
  readonly embedding: readonly number[];
}

export interface CandidateLesson {
  readonly id: string;
  readonly companyId: string;
  readonly proposerModel: string;
  readonly lessonText: string;
  readonly provenanceIds: readonly string[];
  readonly sourceType: ExperienceSourceType;
  readonly distinctCompaniesInEvidence: readonly string[];
}

export interface HeldOutEvalCase {
  readonly caseId: string;
  readonly isHeldOut: boolean;
  readonly codeCheckPassed: boolean;
  readonly judgePassed: boolean;
  readonly baselinePassed: boolean;
}

export type GateVerdict =
  | { readonly passed: true; readonly passRate: number; readonly regressions: 0 }
  | { readonly passed: false; readonly reason: string };

export class SelfImprovementStore {
  private readonly experience: ExperienceRecord[] = [];
  private readonly memory: MemoryRecord[] = [];
  private readonly candidates: CandidateLesson[] = [];

  /** Masks experience text through Step 31 privacy module before storing (fails closed). */
  async recordExperience(
    ctx: TenantContext,
    input: {
      readonly correlationId: string;
      readonly sourceType: ExperienceSourceType;
      readonly summary: string;
      readonly correctionNote: string;
      readonly costUsdMicro: number;
    },
    privacyBackend: PrivacyFilterBackend
  ): Promise<{ readonly ok: true; readonly record: ExperienceRecord } | { readonly ok: false; readonly reason: "FILTER_UNAVAILABLE_FAIL_CLOSED" }> {
    const maskedSummary = await maskTextFailClosed(input.summary, privacyBackend);
    if (!maskedSummary.ok) return { ok: false, reason: "FILTER_UNAVAILABLE_FAIL_CLOSED" };
    const maskedCorrection = await maskTextFailClosed(input.correctionNote, privacyBackend);
    if (!maskedCorrection.ok) return { ok: false, reason: "FILTER_UNAVAILABLE_FAIL_CLOSED" };

    const record: ExperienceRecord = Object.freeze({
      id: `exp-${randomUUID()}`,
      companyId: ctx.companyId,
      correlationId: input.correlationId,
      sourceType: input.sourceType,
      summaryMasked: maskedSummary.sanitizedText,
      correctionNoteMasked: maskedCorrection.sanitizedText,
      costUsdMicro: input.costUsdMicro,
      createdAt: new Date().toISOString(),
    });
    this.experience.push(record);
    return { ok: true, record };
  }

  /** Seeds an already-approved lesson into company-scoped memory (NEVER called by Dream). */
  seedApprovedMemory(ctx: TenantContext, input: { readonly lessonText: string; readonly provenanceIds: readonly string[]; readonly version: string }): MemoryRecord {
    const rec: MemoryRecord = Object.freeze({
      id: `mem-${randomUUID()}`,
      companyId: ctx.companyId,
      scope: "company",
      lessonText: input.lessonText,
      provenanceIds: [...input.provenanceIds],
      version: input.version,
      status: "approved",
      embedding: embedTextOffline(input.lessonText),
    });
    this.memory.push(rec);
    return rec;
  }

  /** Filters strictly by `ctx.companyId` BEFORE similarity search! */
  searchMemory(ctx: TenantContext, query: string, minSimilarity = 0.15): readonly { readonly id: string; readonly lessonText: string; readonly version: string; readonly similarity: number }[] {
    const qVec = embedTextOffline(query);
    return this.memory
      .filter((m) => m.companyId === ctx.companyId && m.status === "approved") // tenant filter BEFORE similarity
      .map((m) => ({
        id: m.id,
        lessonText: m.lessonText,
        version: m.version,
        similarity: Number(cosineSimilarity(qVec, m.embedding).toFixed(4)),
      }))
      .filter((r) => r.similarity >= minSimilarity)
      .sort((a, b) => b.similarity - a.similarity);
  }

  /** Strictly tenant-scoped inspection helpers for `experience` and `candidate_lessons`. */
  getExperienceForCompany(ctx: TenantContext): readonly ExperienceRecord[] {
    return this.experience.filter((e) => e.companyId === ctx.companyId);
  }

  getCandidatesForCompany(ctx: TenantContext): readonly CandidateLesson[] {
    return this.candidates.filter((c) => c.companyId === ctx.companyId);
  }

  countForCompany(companyId: string): { readonly experience: number; readonly memory: number; readonly candidates: number } {
    return {
      experience: this.experience.filter((e) => e.companyId === companyId).length,
      memory: this.memory.filter((m) => m.companyId === companyId).length,
      candidates: this.candidates.filter((c) => c.companyId === companyId).length,
    };
  }

  /** Provenance-based erasure: deleting an experience record removes all derived candidates & memory. */
  eraseExperienceAndDerivedLessons(companyId: string, experienceId: string): { readonly experience: number; readonly memory: number; readonly candidates: number } {
    let expRemoved = 0;
    let memRemoved = 0;
    let candRemoved = 0;
    for (let i = this.experience.length - 1; i >= 0; i--) {
      if (this.experience[i]?.companyId === companyId && this.experience[i]?.id === experienceId) {
        this.experience.splice(i, 1);
        expRemoved += 1;
      }
    }
    for (let i = this.memory.length - 1; i >= 0; i--) {
      if (this.memory[i]?.companyId === companyId && this.memory[i]?.provenanceIds.includes(experienceId)) {
        this.memory.splice(i, 1);
        memRemoved += 1;
      }
    }
    for (let i = this.candidates.length - 1; i >= 0; i--) {
      if (this.candidates[i]?.companyId === companyId && this.candidates[i]?.provenanceIds.includes(experienceId)) {
        this.candidates.splice(i, 1);
        candRemoved += 1;
      }
    }
    return { experience: expRemoved, memory: memRemoved, candidates: candRemoved };
  }

  /** Deletes all rows belonging to `companyId` across `experience`, `memory`, and `candidate_lessons`. */
  deleteCompany(companyId: string): number {
    let removed = 0;
    for (let i = this.experience.length - 1; i >= 0; i--) {
      if (this.experience[i]?.companyId === companyId) {
        this.experience.splice(i, 1);
        removed += 1;
      }
    }
    for (let i = this.memory.length - 1; i >= 0; i--) {
      if (this.memory[i]?.companyId === companyId) {
        this.memory.splice(i, 1);
        removed += 1;
      }
    }
    for (let i = this.candidates.length - 1; i >= 0; i--) {
      if (this.candidates[i]?.companyId === companyId) {
        this.candidates.splice(i, 1);
        removed += 1;
      }
    }
    return removed;
  }

  /** Snapshot helper used by tests to prove Dream never mutates memory. */
  snapshotMemoryJson(): string {
    return JSON.stringify(this.memory);
  }

  /**
   * Dream Workflow: reads ONLY `ctx.companyId`'s experience and writes
   * candidates ONLY — leaves `this.memory` byte-for-byte unchanged!
   */
  runDreamWorkflow(ctx: TenantContext, proposerModel: string): readonly CandidateLesson[] {
    const companyExp = this.experience.filter((e) => e.companyId === ctx.companyId);
    const created: CandidateLesson[] = [];

    const humanCorrections = companyExp.filter((e) => e.sourceType === "human_correction");
    if (humanCorrections.length >= 3) {
      const candidate: CandidateLesson = Object.freeze({
        id: `cand-${randomUUID()}`,
        companyId: ctx.companyId,
        proposerModel,
        lessonText: humanCorrections[0]!.correctionNoteMasked,
        provenanceIds: humanCorrections.map((e) => e.id),
        sourceType: "human_correction",
        distinctCompaniesInEvidence: [ctx.companyId],
      });
      this.candidates.push(candidate);
      created.push(candidate);
    }

    return created;
  }

  /**
   * Pre-committed Evaluation Gate (code checks first, held-out only,
   * judge model strictly different from proposer, single-company evidence).
   */
  evaluateCandidateGate(
    candidate: CandidateLesson,
    options: { readonly judgeModel: string; readonly cases: readonly HeldOutEvalCase[]; readonly minPassRate?: number }
  ): GateVerdict {
    if (candidate.distinctCompaniesInEvidence.length !== 1) {
      return { passed: false, reason: "CROSS_TENANT_EVIDENCE_REJECTED" };
    }
    if (candidate.sourceType === "customer_doc_only" || candidate.sourceType === "supplier_text_only") {
      return { passed: false, reason: "UNTRUSTED_SOLO_SOURCE_REJECTED" };
    }
    if (candidate.provenanceIds.length < 3) {
      return { passed: false, reason: "INSUFFICIENT_INDEPENDENT_ASSIGNMENTS" };
    }
    if (options.judgeModel === candidate.proposerModel) {
      return { passed: false, reason: "SELF_JUDGING_FORBIDDEN" };
    }
    if (options.cases.length === 0 || options.cases.some((c) => !c.isHeldOut)) {
      return { passed: false, reason: "NON_HELD_OUT_CASE_DETECTED" };
    }

    let passedCount = 0;
    let regressions = 0;
    for (const c of options.cases) {
      // Deterministic code check FIRST, then independent judge check
      const ok = c.codeCheckPassed && c.judgePassed;
      if (ok) passedCount += 1;
      if (c.baselinePassed && !ok) regressions += 1;
    }

    const passRate = passedCount / options.cases.length;
    const minBar = options.minPassRate ?? 0.8;
    if (regressions > 0) {
      return { passed: false, reason: `REGRESSION_DETECTED (${regressions})` };
    }
    if (passRate < minBar) {
      return { passed: false, reason: `BELOW_PASS_BAR (${passRate.toFixed(2)} < ${minBar})` };
    }
    return { passed: true, passRate: Number(passRate.toFixed(2)), regressions: 0 };
  }

  /** Recurring procedures may ONLY enter KSoR as `status: "draft"` for expert approval. */
  proposeKsorDraft(candidate: CandidateLesson): { readonly status: "draft"; readonly ruleText: string; readonly provenanceIds: readonly string[] } {
    return Object.freeze({
      status: "draft",
      ruleText: candidate.lessonText,
      provenanceIds: candidate.provenanceIds,
    });
  }
}

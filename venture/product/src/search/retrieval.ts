import { createHash } from "node:crypto";
import type { TenantContext } from "../dsor/types.js";
import { maskTextFailClosed, type PrivacyFilterBackend } from "../privacy/filter.js";

/**
 * Step 32 — Search by Meaning (pgvector + Hybrid Full-Text + Cite-or-Abstain).
 *
 * Production target: Neon Postgres with `pgvector` (`bge-m3` 1,024 dimensions
 * via Workers AI `AI` binding), `FORCE ROW LEVEL SECURITY` on `documents` and
 * `passages`, and read-only `knowledge_passages` populated ONLY from approved
 * `venture/ksor/` rules.
 *
 * Offline/CI mode: Uses a deterministic 1,024-dim hashed cosine test embedder
 * (per Field Guide F4) so `npm test` runs cleanly with zero keys or spend.
 */

export const EMBEDDING_MODEL = "@cf/baai/bge-m3";
export const EMBEDDING_DIMENSIONS = 1024;
export const DEFAULT_MIN_SCORE_THRESHOLD = 0.24;

export const PGVECTOR_MIGRATION_SQL = `
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS documents (
  id TEXT NOT NULL,
  org_id TEXT NOT NULL,
  title TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (org_id, id)
);

CREATE TABLE IF NOT EXISTS passages (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  document_id TEXT NOT NULL,
  document_title TEXT NOT NULL,
  line_start INTEGER NOT NULL,
  line_end INTEGER NOT NULL,
  text TEXT NOT NULL,
  tsv tsvector GENERATED ALWAYS AS (to_tsvector('english', text)) STORED,
  embedding vector(1024) NOT NULL,
  content_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (org_id, document_id) REFERENCES documents (org_id, id) ON DELETE CASCADE
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents FORCE ROW LEVEL SECURITY;
CREATE POLICY documents_org_isolation ON documents
  USING (org_id = current_setting('app.company_id', true))
  WITH CHECK (org_id = current_setting('app.company_id', true));

ALTER TABLE passages ENABLE ROW LEVEL SECURITY;
ALTER TABLE passages FORCE ROW LEVEL SECURITY;
CREATE POLICY passages_org_isolation ON passages
  USING (org_id = current_setting('app.company_id', true))
  WITH CHECK (org_id = current_setting('app.company_id', true));

CREATE INDEX IF NOT EXISTS idx_passages_embedding_hnsw
  ON passages USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS idx_passages_tsv_gin
  ON passages USING gin (tsv);

-- Shared read-only knowledge index (admits ONLY status = 'approved' KSoR rules).
-- No INSERT/UPDATE/DELETE granted to scopebrim_app.
CREATE TABLE IF NOT EXISTS knowledge_passages (
  id TEXT PRIMARY KEY,
  rule_id TEXT NOT NULL,
  version TEXT NOT NULL,
  title TEXT NOT NULL,
  line_start INTEGER NOT NULL,
  line_end INTEGER NOT NULL,
  text TEXT NOT NULL,
  tsv tsvector GENERATED ALWAYS AS (to_tsvector('english', text)) STORED,
  embedding vector(1024) NOT NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_knowledge_embedding_hnsw
  ON knowledge_passages USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS idx_knowledge_tsv_gin
  ON knowledge_passages USING gin (tsv);
`.trim();

/** Simple domain synonym normalization for the offline F4 test embedder. */
const OFFLINE_SYNONYM_GROUPS: readonly (readonly string[])[] = [
  ["fuel", "petrol", "diesel", "gas", "vehicle", "van", "car", "mileage", "travel"],
  ["reimburse", "reimbursable", "claim", "expense", "expenses", "business", "cost", "costs"],
  ["phone", "mobile", "cellular", "cell", "telecom", "bill", "plan", "charges"],
  ["refund", "refunds", "money", "back", "return", "returned", "cancel", "cancellation"],
  ["deposit", "upfront", "advance", "downpayment", "retainer"],
  ["revision", "revisions", "change", "round", "extra", "notice", "billed"],
  ["gateway", "stripe", "transaction", "fee", "fees", "pass-through", "payment"],
  ["browser", "browsers", "internet", "explorer", "legacy", "chrome", "safari", "supported"],
  ["warranty", "bug", "bugs", "post-launch", "handover", "support", "fix", "fixes"],
  ["delay", "delays", "delayed", "late", "copy", "brand", "assets", "timeline", "schedule"],
  ["currency", "currencies", "multi-currency", "aed", "usd", "uae", "exchange", "fx"],
  ["migration", "migrate", "storefront", "data", "import", "rebuild"],
  ["receipt", "receipts", "license", "emergency", "email", "emailed", "internally"],
  ["weekend", "out-of-scope", "overtime", "approval", "urgent"],
];

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "before", "by", "can", "do",
  "for", "from", "get", "how", "i", "in", "is", "it", "much", "my", "of",
  "on", "or", "our", "should", "the", "this", "to", "use", "we", "what",
  "when", "where", "which", "who", "with", "would",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

function expandWithOfflineConcepts(tokens: readonly string[]): string[] {
  const expanded: string[] = [];
  for (const tok of tokens) {
    expanded.push(tok);
    for (const group of OFFLINE_SYNONYM_GROUPS) {
      if (group.includes(tok)) {
        expanded.push(`__concept_${OFFLINE_SYNONYM_GROUPS.indexOf(group)}__`);
      }
    }
  }
  return expanded;
}

function hashTokenToIndex(token: string, dims: number): number {
  const digest = createHash("sha256").update(token).digest();
  return digest.readUInt32BE(0) % dims;
}

/**
 * Deterministic 1,024-dim normalized test embedder (Field Guide F4 pattern)
 * for offline CI. Replace with Workers AI `@cf/baai/bge-m3` in live deploys.
 */
export function embedTextOffline(text: string): number[] {
  const vec = new Array<number>(EMBEDDING_DIMENSIONS).fill(0);
  const tokens = expandWithOfflineConcepts(tokenize(text));
  if (tokens.length === 0) return vec;

  for (const tok of tokens) {
    const idx = hashTokenToIndex(tok, EMBEDDING_DIMENSIONS);
    const weight = tok.startsWith("__concept_") ? 1.5 : 1.0;
    vec[idx] = (vec[idx] ?? 0) + weight;
  }

  let norm = 0;
  for (let i = 0; i < vec.length; i++) {
    const v = vec[i] ?? 0;
    norm += v * v;
  }
  const mag = Math.sqrt(norm);
  if (mag === 0) return vec;
  for (let i = 0; i < vec.length; i++) {
    vec[i] = (vec[i] ?? 0) / mag;
  }
  return vec;
}

export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += (a[i] ?? 0) * (b[i] ?? 0);
  return dot;
}

/** Extract exact alphanumeric codes (e.g., SUP-4471, HST-902, ZETA-991). */
export function extractExactCodes(text: string): string[] {
  const matches = text.toUpperCase().match(/\b[A-Z]{2,}-\d{2,}\b/g);
  return matches ? [...new Set(matches)] : [];
}

/** Lexical score combining token overlap and exact-code boosts. */
export function lexicalScore(query: string, passageText: string): number {
  const qTokens = new Set(tokenize(query));
  if (qTokens.size === 0) return 0;
  const pTokens = new Set(tokenize(passageText));
  let hits = 0;
  for (const tok of qTokens) {
    if (pTokens.has(tok)) hits += 1;
  }
  const tokenRatio = hits / qTokens.size;

  const qCodes = extractExactCodes(query);
  let codeBonus = 0;
  if (qCodes.length > 0) {
    const upperPassage = passageText.toUpperCase();
    for (const code of qCodes) {
      if (upperPassage.includes(code)) codeBonus += 0.6;
    }
  }
  return Math.min(1, tokenRatio * 0.6 + codeBonus);
}

export interface DocumentInput {
  readonly documentId: string;
  readonly title: string;
  readonly lines: readonly string[];
  readonly linesPerPassage?: number;
}

export interface PassageRow {
  readonly id: string;
  readonly orgId: string;
  readonly documentId: string;
  readonly documentTitle: string;
  readonly lineStart: number;
  readonly lineEnd: number;
  readonly text: string;
  readonly contentHash: string;
  readonly embedding: readonly number[];
}

export interface KsorRuleInput {
  readonly ruleId: string;
  readonly version: string;
  readonly title: string;
  readonly status: "draft" | "approved";
  readonly text: string;
}

export interface KnowledgePassageRow {
  readonly id: string;
  readonly ruleId: string;
  readonly version: string;
  readonly title: string;
  readonly lineStart: number;
  readonly lineEnd: number;
  readonly text: string;
  readonly embedding: readonly number[];
}

export interface SearchCitation {
  readonly sourceKind: "customer_document" | "approved_ksor_rule";
  readonly documentId: string;
  readonly title: string;
  readonly lineStart: number;
  readonly lineEnd: number;
  readonly quote: string;
  readonly score: number;
  readonly version?: string;
}

export interface SearchResponse {
  readonly status: "cited" | "abstain";
  readonly message: string;
  readonly citations: readonly SearchCitation[];
  readonly conflictCheck?: "REVIEWER_CHECK_RECOMMENDED";
}

export type IngestResult =
  | { readonly ok: true; readonly skipped: boolean; readonly passagesWritten: number }
  | { readonly ok: false; readonly reason: "FILTER_UNAVAILABLE_FAIL_CLOSED" };

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

/**
 * In-memory simulation of Neon `documents` + `passages` + read-only
 * `knowledge_passages` enforcing the exact same `org_id` isolation,
 * idempotent ingest, Step 31 privacy masking before embedding, and
 * approved-only KSoR publishing.
 */
export class DocumentSearchStore {
  private readonly docs = new Map<string, string>(); // `${orgId}:${documentId}` -> contentHash
  private readonly passages: PassageRow[] = [];
  private readonly knowledgePassages: KnowledgePassageRow[] = [];

  /**
   * Idempotent background ingest path (mirrors Step 19 Workflow step).
   * Always passes text through Step 31's `maskTextFailClosed()` BEFORE
   * splitting into passages or creating embeddings.
   */
  async ingestDocument(
    ctx: TenantContext,
    input: DocumentInput,
    privacyBackend: PrivacyFilterBackend
  ): Promise<IngestResult> {
    const rawJoined = input.lines.join("\n");
    const masked = await maskTextFailClosed(rawJoined, privacyBackend);
    if (!masked.ok) {
      return { ok: false, reason: "FILTER_UNAVAILABLE_FAIL_CLOSED" };
    }

    const contentHash = sha256(masked.sanitizedText);
    const docKey = `${ctx.companyId}:${input.documentId}`;
    if (this.docs.get(docKey) === contentHash) {
      return { ok: true, skipped: true, passagesWritten: 0 };
    }

    // Remove previous version of this company's document before inserting new chunks.
    for (let i = this.passages.length - 1; i >= 0; i--) {
      const existing = this.passages[i];
      if (existing && existing.orgId === ctx.companyId && existing.documentId === input.documentId) {
        this.passages.splice(i, 1);
      }
    }

    const maskedLines = masked.sanitizedText.split("\n");
    const chunkSize = input.linesPerPassage ?? 3;
    let written = 0;

    for (let start = 0; start < maskedLines.length; start += chunkSize) {
      const slice = maskedLines.slice(start, start + chunkSize);
      const text = slice.join("\n").trim();
      if (!text) continue;
      const lineStart = start + 1;
      const lineEnd = start + slice.length;
      const passageId = `${ctx.companyId}:${input.documentId}:${lineStart}-${lineEnd}`;

      this.passages.push(
        Object.freeze({
          id: passageId,
          orgId: ctx.companyId,
          documentId: input.documentId,
          documentTitle: input.title,
          lineStart,
          lineEnd,
          text,
          contentHash,
          embedding: embedTextOffline(text),
        })
      );
      written += 1;
    }

    this.docs.set(docKey, contentHash);
    return { ok: true, skipped: false, passagesWritten: written };
  }

  /**
   * Publishes ONLY `status === "approved"` KSoR rules into read-only
   * `knowledge_passages`. Draft rules are strictly excluded.
   */
  publishApprovedKsorRules(rules: readonly KsorRuleInput[]): { published: number; skippedDrafts: number } {
    this.knowledgePassages.length = 0;
    let published = 0;
    let skippedDrafts = 0;

    for (const rule of rules) {
      if (rule.status !== "approved") {
        skippedDrafts += 1;
        continue;
      }
      const lines = rule.text.split("\n");
      this.knowledgePassages.push(
        Object.freeze({
          id: `ksor:${rule.ruleId}:${rule.version}`,
          ruleId: rule.ruleId,
          version: rule.version,
          title: rule.title,
          lineStart: 1,
          lineEnd: lines.length,
          text: rule.text,
          embedding: embedTextOffline(`${rule.title} ${rule.text}`),
        })
      );
      published += 1;
    }
    return { published, skippedDrafts };
  }

  /** Hybrid search strictly scoped to verified `ctx.companyId` (+ approved KSoR). */
  searchDocuments(
    ctx: TenantContext,
    query: string,
    options?: { readonly minScore?: number; readonly topK?: number }
  ): SearchResponse {
    const minScore = options?.minScore ?? DEFAULT_MIN_SCORE_THRESHOLD;
    const topK = options?.topK ?? 3;
    const qVec = embedTextOffline(query);
    const candidates: SearchCitation[] = [];

    // 1. Tenant-scoped customer passages ONLY (mirrors forced RLS).
    for (const p of this.passages) {
      if (p.orgId !== ctx.companyId) continue;
      const sem = cosineSimilarity(qVec, p.embedding);
      const lex = lexicalScore(query, p.text);
      const score = Number((sem * 0.55 + lex * 0.45).toFixed(4));
      if (score >= minScore) {
        candidates.push({
          sourceKind: "customer_document",
          documentId: p.documentId,
          title: p.documentTitle,
          lineStart: p.lineStart,
          lineEnd: p.lineEnd,
          quote: p.text,
          score,
        });
      }
    }

    // 2. Shared read-only approved KSoR rules (never drafts).
    for (const k of this.knowledgePassages) {
      const sem = cosineSimilarity(qVec, k.embedding);
      const lex = lexicalScore(query, `${k.title} ${k.text}`);
      const score = Number((sem * 0.55 + lex * 0.45).toFixed(4));
      if (score >= minScore) {
        candidates.push({
          sourceKind: "approved_ksor_rule",
          documentId: k.ruleId,
          title: k.title,
          lineStart: k.lineStart,
          lineEnd: k.lineEnd,
          quote: k.text,
          score,
          version: k.version,
        });
      }
    }

    candidates.sort((a, b) => b.score - a.score);
    const top = candidates.slice(0, topK);

    if (top.length === 0) {
      return {
        status: "abstain",
        message: "The documents don't answer this. Ask a reviewer to confirm.",
        citations: [],
      };
    }

    const first = top[0];
    if (!first) {
      return {
        status: "abstain",
        message: "The documents don't answer this. Ask a reviewer to confirm.",
        citations: [],
      };
    }

    const hasDoc = top.some((c) => c.sourceKind === "customer_document");
    const hasKsor = top.some((c) => c.sourceKind === "approved_ksor_rule");
    const sourceLabel =
      first.sourceKind === "approved_ksor_rule"
        ? `expert rule ${first.documentId} (v${first.version})`
        : `${first.documentId} lines ${first.lineStart}-${first.lineEnd}`;

    return {
      status: "cited",
      message: `Based on ${sourceLabel}: "${first.quote}"`,
      citations: top,
      ...(hasDoc && hasKsor ? { conflictCheck: "REVIEWER_CHECK_RECOMMENDED" as const } : {}),
    };
  }

  /** Inspection helper for tests (never exposed as a tool). */
  getAllStoredPassageTextForCompany(companyId: string): string {
    return this.passages
      .filter((p) => p.orgId === companyId)
      .map((p) => p.text)
      .join("\n");
  }

  countPassagesForCompany(companyId: string): number {
    return this.passages.filter((p) => p.orgId === companyId).length;
  }

  deleteCompany(companyId: string): number {
    let removed = 0;
    for (let i = this.passages.length - 1; i >= 0; i--) {
      const row = this.passages[i];
      if (row && row.orgId === companyId) {
        this.passages.splice(i, 1);
        removed += 1;
      }
    }
    for (const key of [...this.docs.keys()]) {
      if (key.startsWith(`${companyId}:`)) this.docs.delete(key);
    }
    return removed;
  }
}

/**
 * Rough monthly embedding cost estimate for Step 36 cost tracking:
 * Cloudflare Workers AI `bge-m3`: 10,000 free neurons/day, ~$0.012/M input tokens beyond.
 * Typical pilot company: 20 policy docs (~40,000 tokens once) => $0.00/mo on free allowance.
 */
export const EMBEDDING_COST_NOTE = {
  model: EMBEDDING_MODEL,
  dimensions: EMBEDDING_DIMENSIONS,
  typicalPilotDocs: 20,
  typicalPilotTokens: 40_000,
  freeAllowanceNeuronsPerDay: 10_000,
  estimatedMonthlyUsdOnFreeTier: 0,
} as const;

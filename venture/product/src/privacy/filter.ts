import { randomUUID } from "node:crypto";
import type { TenantContext } from "../dsor/types.js";

/**
 * Step 31 — Single Privacy Module (`detect`, `mask`, `maskAndRestore`, `restore`).
 * Combines fixed-format regex rules with an injectable OpenAI Privacy Filter
 * container client, ALWAYS failing closed when the filter cannot answer.
 *
 * Honest limit: This is a measured defense-in-depth layer, NOT anonymization
 * or a compliance guarantee.
 */

export type PrivacyLabel =
  | "PRIVATE_EMAIL"
  | "PRIVATE_PHONE"
  | "ACCOUNT_NUMBER"
  | "SECRET"
  | "PRIVATE_PERSON";

export interface DetectedSpan {
  readonly label: PrivacyLabel;
  readonly value: string;
  readonly start: number;
  readonly end: number;
}

export interface PrivacyFilterBackend {
  detectSpans(text: string): Promise<readonly DetectedSpan[]>;
}

const FIXED_FORMAT_RULES: readonly { label: PrivacyLabel; pattern: RegExp }[] = [
  { label: "PRIVATE_EMAIL", pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  // PK CNIC (XXXXX-XXXXXXX-X), UAE Emirates ID (784-XXXX-XXXXXXX-X), IBANs (PK/AE/GB/DE/FR/etc.), and 12–16 digit spaced/dashed account/card numbers
  { label: "ACCOUNT_NUMBER", pattern: /\b784-\d{4}-\d{7}-\d\b/g },
  { label: "ACCOUNT_NUMBER", pattern: /\b\d{5}-\d{7}-\d\b/g },
  { label: "ACCOUNT_NUMBER", pattern: /\b(?:PK|AE|GB|DE|FR|NL|ES|IT)\d{2}[A-Z0-9]{11,30}\b/g },
  { label: "ACCOUNT_NUMBER", pattern: /\b\d{4}[-\s]\d{4}[-\s]\d{4}(?:[-\s]\d{4})?\b/g },
  // Regional & international mobile/landline formats: PK (+92/03XX), UAE (+971), UK (+44), EU (+49/+33), US/intl
  { label: "PRIVATE_PHONE", pattern: /(?:\+92[\s-]?3\d{2}[\s-]?\d{7}|\b03\d{2}[\s-]?\d{7})\b/g },
  { label: "PRIVATE_PHONE", pattern: /\+971[\s-]?5\d[\s-]?\d{3}[\s-]?\d{4}\b/g },
  { label: "PRIVATE_PHONE", pattern: /\+44[\s-]?7\d{3}[\s-]?\d{6}\b/g },
  { label: "PRIVATE_PHONE", pattern: /\+(?:49|33|31|34|39)[\s-]?\d{2,4}[\s-]?\d{3,4}[\s-]?\d{3,4}\b/g },
  { label: "PRIVATE_PHONE", pattern: /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3}\)?[\s-]?)?\d{3}[\s-]\d{4}\b/g },
  // Common provider API keys & secrets
  { label: "SECRET", pattern: /\b(?:sk|sb_live|pk_live|AIza|ghp_|xoxb-)[A-Za-z0-9_-]{12,}\b/g },
];

export function detectFixedFormats(text: string): DetectedSpan[] {
  const spans: DetectedSpan[] = [];
  for (const rule of FIXED_FORMAT_RULES) {
    rule.pattern.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = rule.pattern.exec(text)) !== null) {
      spans.push({
        label: rule.label,
        value: m[0],
        start: m.index,
        end: m.index + m[0].length,
      });
    }
  }
  return spans;
}

export interface PlaceholderMappingRow {
  readonly mappingId: string;
  readonly companyId: string;
  readonly placeholder: string;
  readonly originalValue: string;
  readonly label: PrivacyLabel;
  readonly expiresAtMs: number;
}

/**
 * Tenant-scoped placeholder mapping store (mirrors Neon table with FORCE RLS).
 * Every row carries `companyId` and expires per retention policy (7 days).
 */
export class PlaceholderMappingStore {
  private readonly rows: PlaceholderMappingRow[] = [];

  save(ctx: TenantContext, placeholder: string, originalValue: string, label: PrivacyLabel, expiresAtMs: number): void {
    this.rows.push(
      Object.freeze({
        mappingId: `pm-${randomUUID()}`,
        companyId: ctx.companyId,
        placeholder,
        originalValue,
        label,
        expiresAtMs,
      })
    );
  }

  restoreText(ctx: TenantContext, maskedText: string): string {
    let out = maskedText;
    for (const row of this.rows) {
      if (row.companyId !== ctx.companyId) continue; // Strict tenant wall
      out = out.split(row.placeholder).join(row.originalValue);
    }
    return out;
  }

  countForCompany(companyId: string): number {
    return this.rows.filter((r) => r.companyId === companyId).length;
  }

  deleteCompany(companyId: string): number {
    const before = this.rows.length;
    const kept = this.rows.filter((r) => r.companyId !== companyId);
    this.rows.length = 0;
    this.rows.push(...kept);
    return before - kept.length;
  }

  purgeExpired(nowMs: number): number {
    const before = this.rows.length;
    const kept = this.rows.filter((r) => r.expiresAtMs > nowMs);
    this.rows.length = 0;
    this.rows.push(...kept);
    return before - kept.length;
  }
}

export type PrivacyResult =
  | { readonly ok: true; readonly sanitizedText: string; readonly spansFound: number }
  | { readonly ok: false; readonly reason: "FILTER_UNAVAILABLE_FAIL_CLOSED" };

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function dedupeNonOverlapping(spans: readonly DetectedSpan[]): DetectedSpan[] {
  const unique = [...new Map(spans.map((s) => [s.value, s])).values()].sort((a, b) => b.value.length - a.value.length);
  const kept: DetectedSpan[] = [];
  for (const span of unique) {
    // Skip sub-spans completely contained inside a longer span (e.g., phone regex inside account #)
    if (kept.some((longer) => longer.value.includes(span.value))) continue;
    kept.push(span);
  }
  return kept;
}

/**
 * Masks fixed-format PII + model-detected spans, failing closed if the container is down.
 */
export async function maskTextFailClosed(
  text: string,
  backend: PrivacyFilterBackend
): Promise<PrivacyResult> {
  let modelSpans: readonly DetectedSpan[];
  try {
    modelSpans = await backend.detectSpans(text);
  } catch {
    return { ok: false, reason: "FILTER_UNAVAILABLE_FAIL_CLOSED" };
  }

  const unique = dedupeNonOverlapping([...detectFixedFormats(text), ...modelSpans]);
  let sanitized = text;
  for (const span of unique) {
    sanitized = sanitized.split(span.value).join(`[${span.label}]`);
  }
  return { ok: true, sanitizedText: sanitized, spansFound: unique.length };
}

/**
 * Masks with numbered placeholders stored in the company's own DB mapping,
 * so code can restore exact values later without the model ever seeing them.
 */
export async function maskAndRestoreFailClosed(
  ctx: TenantContext,
  text: string,
  backend: PrivacyFilterBackend,
  mappingStore: PlaceholderMappingStore,
  nowMs = Date.now()
): Promise<PrivacyResult> {
  let modelSpans: readonly DetectedSpan[];
  try {
    modelSpans = await backend.detectSpans(text);
  } catch {
    return { ok: false, reason: "FILTER_UNAVAILABLE_FAIL_CLOSED" };
  }

  const unique = dedupeNonOverlapping([...detectFixedFormats(text), ...modelSpans]);
  let sanitized = text;
  unique.forEach((span, idx) => {
    const placeholder = `<<${span.label}_${idx + 1}>>`;
    mappingStore.save(ctx, placeholder, span.value, span.label, nowMs + SEVEN_DAYS_MS);
    sanitized = sanitized.split(span.value).join(placeholder);
  });

  return { ok: true, sanitizedText: sanitized, spansFound: unique.length };
}

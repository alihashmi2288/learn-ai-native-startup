import type { DsorDoor } from "../dsor/door.js";
import { isValidMinorAmount, type Currency, type TenantContext } from "../dsor/types.js";

/**
 * Step 26 — Validated Import Through the Governed Door (DSoR).
 * Existing customer proposal exports enter ONLY via this validated path
 * (never hand-edited SQL inserts). Malformed rows are refused cleanly.
 */

export interface ImportProposalRow {
  readonly clientRef: string;
  readonly title: string;
  readonly summary: string;
  readonly proposalDate: string;
  readonly amountMinor: string;
  readonly currency: string;
  readonly idempotencyKey: string;
}

export interface ImportSummary {
  readonly imported: number;
  readonly rejected: number;
  readonly errors: readonly { rowIndex: number; reason: string }[];
}

const VALID_CURRENCIES = new Set<Currency>(["USD", "AED", "PKR"]);

export async function importExistingProposalsViaDsor(
  ctx: TenantContext,
  door: DsorDoor,
  rows: readonly unknown[]
): Promise<ImportSummary> {
  let imported = 0;
  const errors: { rowIndex: number; reason: string }[] = [];

  for (let i = 0; i < rows.length; i++) {
    const raw = rows[i] as Partial<ImportProposalRow> | null;
    if (!raw || typeof raw !== "object") {
      errors.push({ rowIndex: i, reason: "ROW_NOT_OBJECT" });
      continue;
    }
    if (!raw.clientRef?.trim() || !raw.title?.trim() || !raw.summary?.trim() || !raw.idempotencyKey?.trim()) {
      errors.push({ rowIndex: i, reason: "MISSING_REQUIRED_FIELD" });
      continue;
    }
    if (!raw.proposalDate || !/^\d{4}-\d{2}-\d{2}$/.test(raw.proposalDate)) {
      errors.push({ rowIndex: i, reason: "INVALID_DATE_FORMAT" });
      continue;
    }
    if (!raw.currency || !VALID_CURRENCIES.has(raw.currency as Currency)) {
      errors.push({ rowIndex: i, reason: "UNSUPPORTED_CURRENCY" });
      continue;
    }
    if (!raw.amountMinor || !isValidMinorAmount(raw.amountMinor)) {
      errors.push({ rowIndex: i, reason: "INVALID_AMOUNT_MINOR" });
      continue;
    }

    const res = await door.createProposalDraft(ctx, {
      clientRef: raw.clientRef.trim(),
      title: raw.title.trim(),
      summary: raw.summary.trim(),
      proposalDate: raw.proposalDate,
      total: { amountMinor: raw.amountMinor, currency: raw.currency as Currency },
      exclusions: ["Imported historical record"],
      ksorRulesCited: [],
      idempotencyKey: `import:${raw.idempotencyKey.trim()}`,
    });

    if (res.status === "APPLIED" || res.status === "PENDING_APPROVAL" || res.status === "ALREADY_APPLIED") {
      imported += 1;
    } else {
      errors.push({ rowIndex: i, reason: res.reason });
    }
  }

  return { imported, rejected: errors.length, errors };
}

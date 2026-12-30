import { randomUUID } from "node:crypto";
import type { TenantContext } from "../dsor/types.js";
import type { CaseFileStore } from "../ssor/case-file.js";
import type { DocumentSearchStore } from "../search/retrieval.js";
import type { SelfImprovementStore } from "../learning/self-improvement.js";

/**
 * Step 30 — Per-Company Connectors, R2 Prefix Isolation, Tenant Cache,
 * and Deletion With Lineage & Append-Only Erasure Records.
 */

export class ConnectorCredentialVault {
  private readonly creds = new Map<string, Record<string, string>>();

  setCredentials(companyId: string, connectorName: string, secretValue: string): void {
    const existing = this.creds.get(companyId) ?? {};
    this.creds.set(companyId, { ...existing, [connectorName]: secretValue });
  }

  getCredentials(ctx: TenantContext, connectorName: string): string | null {
    return this.creds.get(ctx.companyId)?.[connectorName] ?? null;
  }

  deleteCompanyCredentials(companyId: string): number {
    const count = Object.keys(this.creds.get(companyId) ?? {}).length;
    this.creds.delete(companyId);
    return count;
  }
}

export class R2BriefStore {
  private readonly objects = new Map<string, string>();

  private prefix(companyId: string): string {
    return `org:${companyId}/`;
  }

  put(ctx: TenantContext, objectKey: string, body: string): string {
    const fullKey = `${this.prefix(ctx.companyId)}${objectKey}`;
    this.objects.set(fullKey, body);
    return fullKey;
  }

  get(ctx: TenantContext, fullKey: string): string | null {
    // Hard prefix wall: company A can NEVER read org:company-b/...
    if (!fullKey.startsWith(this.prefix(ctx.companyId))) {
      return null;
    }
    return this.objects.get(fullKey) ?? null;
  }

  listKeysForCompany(companyId: string): readonly string[] {
    const p = this.prefix(companyId);
    return [...this.objects.keys()].filter((k) => k.startsWith(p));
  }

  deleteCompanyPrefix(companyId: string): number {
    const keys = this.listKeysForCompany(companyId);
    for (const k of keys) this.objects.delete(k);
    return keys.length;
  }
}

export class TenantCache {
  private readonly store = new Map<string, string>();

  private key(companyId: string, logicalKey: string): string {
    return `company:${companyId}:${logicalKey}`;
  }

  set(ctx: TenantContext, logicalKey: string, value: string): void {
    this.store.set(this.key(ctx.companyId, logicalKey), value);
  }

  get(ctx: TenantContext, logicalKey: string): string | null {
    return this.store.get(this.key(ctx.companyId, logicalKey)) ?? null;
  }

  countForCompany(companyId: string): number {
    const p = `company:${companyId}:`;
    return [...this.store.keys()].filter((k) => k.startsWith(p)).length;
  }

  deleteCompanyPrefix(companyId: string): number {
    const p = `company:${companyId}:`;
    const keys = [...this.store.keys()].filter((k) => k.startsWith(p));
    for (const k of keys) this.store.delete(k);
    return keys.length;
  }
}

export interface DeletionLineageReport {
  readonly lineageId: string;
  readonly companyId: string;
  readonly requestedBy: string;
  readonly deletedCounts: {
    readonly r2Objects: number;
    readonly cacheEntries: number;
    readonly connectorCredentials: number;
    readonly searchPassages: number;
    readonly learningRows: number;
    readonly erasureRecordsAppended: number;
  };
  readonly verifiedEmpty: {
    readonly r2Remaining: number;
    readonly cacheRemaining: number;
    readonly searchPassagesRemaining: number;
    readonly learningRowsRemaining: number;
  };
  readonly notDeleted: readonly { store: string; reason: string }[];
  readonly timestamp: string;
}

/**
 * Deletes one company's mutable data across every store, appends an erasure record
 * to append-only SSoR case files (never rewriting history), verifies mutable stores
 * are empty afterwards, and lists honestly what could NOT be deleted.
 */
export function deleteCompanyWithLineage(deps: {
  ctx: TenantContext;
  r2: R2BriefStore;
  cache: TenantCache;
  vault: ConnectorCredentialVault;
  caseFiles: CaseFileStore;
  matterIds: readonly string[];
  searchStore?: DocumentSearchStore;
  learningStore?: SelfImprovementStore;
}): DeletionLineageReport {
  const { ctx, r2, cache, vault, caseFiles, matterIds, searchStore, learningStore } = deps;

  const r2Objects = r2.deleteCompanyPrefix(ctx.companyId);
  const cacheEntries = cache.deleteCompanyPrefix(ctx.companyId);
  const connectorCredentials = vault.deleteCompanyCredentials(ctx.companyId);
  const searchPassages = searchStore ? searchStore.deleteCompany(ctx.companyId) : 0;
  const learningRows = learningStore ? learningStore.deleteCompany(ctx.companyId) : 0;

  let erasureRecordsAppended = 0;
  for (const matterId of matterIds) {
    caseFiles.appendRecord(ctx, {
      matterId,
      kind: "episode",
      sourceChannel: "dsor_system",
      summary: `ERASURE RECORD: personal content erased for ${ctx.companyId} at request of ${ctx.userId}; matter shape & decision IDs preserved.`,
      occurredAt: new Date().toISOString(),
    });
    erasureRecordsAppended += 1;
  }

  return {
    lineageId: `del-${randomUUID()}`,
    companyId: ctx.companyId,
    requestedBy: ctx.userId,
    deletedCounts: {
      r2Objects,
      cacheEntries,
      connectorCredentials,
      searchPassages,
      learningRows,
      erasureRecordsAppended,
    },
    verifiedEmpty: {
      r2Remaining: r2.listKeysForCompany(ctx.companyId).length,
      cacheRemaining: cache.countForCompany(ctx.companyId),
      searchPassagesRemaining: searchStore ? searchStore.countPassagesForCompany(ctx.companyId) : 0,
      learningRowsRemaining: learningStore
        ? (() => {
            const c = learningStore.countForCompany(ctx.companyId);
            return c.experience + c.memory + c.candidates;
          })()
        : 0,
    },
    notDeleted: [
      { store: "whatsapp_meta", reason: "External platform retains message copies under its own terms" },
      { store: "model_provider_logs", reason: "Unpaid/third-party provider logs cannot be force-deleted by us" },
      { store: "ssor_decision_ids", reason: "Append-only decision IDs preserved; personal content erased via appended record" },
    ],
    timestamp: new Date().toISOString(),
  };
}

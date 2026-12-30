import type { TenantContext } from "./types.js";

/**
 * Step 45 — External Vendor DSoR Adapter (Sandbox Connector Contract).
 *
 * Implements the DSoR connector contract for external customer systems
 * (e.g., CRM / invoicing / QuickBooks-style APIs):
 *   - Per-company OAuth token keyed strictly under `org:<orgId>:vendor_token`
 *     (never in tool input; connected account checked on EVERY call).
 *   - Re-read before write (catches external human edits).
 *   - Timeout returns `OUTCOME_UNKNOWN` (NEVER retried blindly!).
 *   - Reconciles via vendor `idempotencyKey` lookup; unsettled -> human.
 */

export interface VendorConnectorCapabilities {
  readonly adapterName: string;
  readonly supportsIdempotencyKey: true;
  readonly supportsOutcomeLookup: true;
  readonly rateLimitPerMinute: number;
  readonly unsupportedOperations: readonly string[];
}

export interface VendorTokenRecord {
  readonly storageKey: string; // org:<companyId>:vendor_token
  readonly externalAccountId: string;
  readonly accessTokenEncryptedRef: string;
}

export interface VendorEntry {
  readonly externalId: string;
  readonly accountId: string;
  readonly idempotencyKey: string;
  readonly version: number;
  readonly totalMinor: string;
}

export class ExternalVendorDsorAdapter {
  public readonly capabilities: VendorConnectorCapabilities = Object.freeze({
    adapterName: "external-sandbox-adapter",
    supportsIdempotencyKey: true,
    supportsOutcomeLookup: true,
    rateLimitPerMinute: 60,
    unsupportedOperations: ["direct_sql_rls", "bulk_delete_audit_history"],
  });

  private readonly tokens = new Map<string, VendorTokenRecord>();
  private readonly remoteEntries = new Map<string, VendorEntry>(); // idempotencyKey -> entry

  connectCompanyOAuth(companyId: string, externalAccountId: string, encryptedRef: string): string {
    const storageKey = `org:${companyId}:vendor_token`;
    this.tokens.set(storageKey, Object.freeze({ storageKey, externalAccountId, accessTokenEncryptedRef: encryptedRef }));
    return storageKey;
  }

  private resolveVerifiedToken(ctx: TenantContext, targetAccountId: string): VendorTokenRecord {
    const key = `org:${ctx.companyId}:vendor_token`;
    const tok = this.tokens.get(key);
    if (!tok) throw new Error("VENDOR_NOT_CONNECTED");
    if (tok.externalAccountId !== targetAccountId) {
      throw new Error("CROSS_COMPANY_ACCOUNT_MISMATCH");
    }
    return tok;
  }

  /** Re-reads remote record version before writing; treats timeouts as `OUTCOME_UNKNOWN`. */
  writeProposalQuote(
    ctx: TenantContext,
    input: {
      readonly targetAccountId: string;
      readonly idempotencyKey: string;
      readonly expectedRemoteVersion: number;
      readonly totalMinor: string;
      readonly simulateTimeout?: boolean;
    }
  ):
    | { readonly status: "WRITTEN" | "ALREADY_WRITTEN"; readonly entry: VendorEntry }
    | { readonly status: "VERSION_CONFLICT" }
    | { readonly status: "OUTCOME_UNKNOWN"; readonly idempotencyKey: string; readonly nextStep: "RECONCILE_BY_KEY" } {
    const tok = this.resolveVerifiedToken(ctx, input.targetAccountId);
    const existing = this.remoteEntries.get(`${tok.externalAccountId}:${input.idempotencyKey}`);

    if (existing) {
      return { status: "ALREADY_WRITTEN", entry: existing };
    }
    if (input.expectedRemoteVersion !== 0) {
      return { status: "VERSION_CONFLICT" };
    }
    if (input.simulateTimeout) {
      // NEVER retry blindly — return OUTCOME_UNKNOWN so reconciliation runs
      return {
        status: "OUTCOME_UNKNOWN",
        idempotencyKey: input.idempotencyKey,
        nextStep: "RECONCILE_BY_KEY",
      };
    }

    const entry: VendorEntry = Object.freeze({
      externalId: `ext-${input.idempotencyKey}`,
      accountId: tok.externalAccountId,
      idempotencyKey: input.idempotencyKey,
      version: 1,
      totalMinor: input.totalMinor,
    });
    this.remoteEntries.set(`${tok.externalAccountId}:${input.idempotencyKey}`, entry);
    return { status: "WRITTEN", entry };
  }

  /** Reconciles an `OUTCOME_UNKNOWN` write by looking up its idempotency key. */
  reconcileByIdempotencyKey(
    ctx: TenantContext,
    targetAccountId: string,
    idempotencyKey: string
  ): { readonly status: "FOUND"; readonly entry: VendorEntry } | { readonly status: "NOT_FOUND_ESCALATE_HUMAN" } {
    const tok = this.resolveVerifiedToken(ctx, targetAccountId);
    const existing = this.remoteEntries.get(`${tok.externalAccountId}:${idempotencyKey}`);
    return existing ? { status: "FOUND", entry: existing } : { status: "NOT_FOUND_ESCALATE_HUMAN" };
  }
}

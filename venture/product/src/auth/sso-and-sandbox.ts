import { randomUUID } from "node:crypto";
import type { OrgRole } from "./tenant.js";

/**
 * Step 47 — Better Auth SSO Plugin Configuration Model (OIDC & SAML per company)
 * + Isolated Nightly-Reset Sandbox Tenant (`org-scopebrim-sandbox`).
 *
 * Official Better Auth plugin reference: https://better-auth.com/docs/plugins/sso
 * Security defaults & hard walls enforced in code:
 *   - `domainVerification: { enabled: true }` required before email-based account linking
 *     or domain-based org provisioning (no deprecated `trustEmailVerified`; keep
 *     `account.accountLinking.requireLocalEmailVerified` at default `true`).
 *   - Identity keyed strictly by `providerId` + OIDC `sub` or SAML `NameID` (`externalSubject`),
 *     never by email address alone.
 *   - Only organization `owner` or `admin` may register, update, verify, or delete an
 *     org-linked SSO provider (`403 FORBIDDEN_SSO_ADMIN_ONLY` for `reviewer`/`viewer`).
 *   - Per-provider OIDC callback URIs (`/sso/callback/{providerId}`) limit RFC 9700 §4.4
 *     mix-up attacks when customers register their own IdPs.
 *   - A user authenticated via Company A's IdP can ONLY ever join Company A.
 *     Spoofed/mismatched `targetOrganizationId` returns `SSO_ORGANIZATION_MISMATCH`.
 *   - Sandbox tenant (`org-scopebrim-sandbox`) holds synthetic-only data (`isSynthetic: true`),
 *     blocks both cross-tenant READS and WRITES (`SANDBOX_CANNOT_ACCESS_CUSTOMER_DATA`),
 *     and restores exact seed fixtures via `resetNightly()`.
 *   - Strict TypeScript (zero unsafe type-erasure casts).
 */

export const SANDBOX_TENANT_ID = "org-scopebrim-sandbox";

export type SsoProtocol = "oidc" | "saml";
export type SsoAdminRole = OrgRole | "admin";

export interface SsoProviderConfig {
  readonly providerId: string;
  readonly organizationId: string;
  readonly protocol: SsoProtocol;
  readonly domain: string;
  readonly domainVerified: boolean;
  readonly issuer: string;
  readonly callbackUri: string;
  readonly defaultRole: OrgRole;
  readonly enabled: boolean;
  readonly createdAt: string;
}

/** Reference Better Auth plugin configuration matching `@better-auth/sso` security defaults. */
export const BETTER_AUTH_SSO_PLUGIN_SPEC = Object.freeze({
  plugin: "sso",
  packageName: "@better-auth/sso",
  domainVerification: Object.freeze({
    enabled: true,
  }),
  accountLinking: Object.freeze({
    requireLocalEmailVerified: true,
  }),
  identityKey: Object.freeze(["providerId", "externalSubject"] as const),
  callbackUriTemplate: "/sso/callback/{providerId}",
  organizationProvisioning: Object.freeze({
    disabled: false,
    defaultRole: "viewer" as OrgRole,
    strictProviderOrganizationMatch: true,
    allowCrossOrgClaimOverride: false,
  }),
  supportedProtocols: Object.freeze(["oidc", "saml"] as const),
  disableImplicitSignUpForUnknownDomain: true,
});

export interface SsoAssertionInput {
  readonly providerId: string;
  readonly email: string;
  /** OIDC `sub` or SAML `NameID` — paired with `providerId` as the canonical identity key. */
  readonly externalSubject: string;
  /** Untrusted org claim sent by caller/IdP assertion — MUST match provider's orgId if present. */
  readonly targetOrganizationId?: string;
}

export type SsoSignInResult =
  | {
      readonly ok: true;
      readonly organizationId: string;
      readonly providerId: string;
      readonly protocol: SsoProtocol;
      readonly identityKey: string;
      readonly email: string;
      readonly assignedRole: OrgRole;
      readonly externalSubject: string;
    }
  | {
      readonly ok: false;
      readonly reason:
        | "SSO_PROVIDER_NOT_FOUND"
        | "SSO_PROVIDER_DISABLED"
        | "SSO_DOMAIN_NOT_VERIFIED"
        | "SSO_DOMAIN_MISMATCH"
        | "SSO_ORGANIZATION_MISMATCH"
        | "SSO_SUBJECT_REQUIRED";
    };

function canManageSso(role: SsoAdminRole): boolean {
  return role === "owner" || role === "admin";
}

export class SsoProviderRegistry {
  private readonly providers = new Map<string, SsoProviderConfig>();
  private readonly domains = new Map<string, string>(); // lowercase domain -> providerId

  registerProvider(input: {
    readonly callerRole: SsoAdminRole;
    readonly providerId: string;
    readonly organizationId: string;
    readonly protocol: SsoProtocol;
    readonly domain: string;
    readonly issuer: string;
    readonly defaultRole?: OrgRole;
    readonly enabled?: boolean;
    readonly domainVerified?: boolean;
    readonly nowIso?: string;
  }):
    | { readonly ok: true; readonly provider: SsoProviderConfig }
    | {
        readonly ok: false;
        readonly status?: 403;
        readonly reason:
          | "FORBIDDEN_SSO_ADMIN_ONLY"
          | "PROVIDER_ALREADY_EXISTS"
          | "DOMAIN_ALREADY_CLAIMED"
          | "INVALID_DOMAIN";
      } {
    if (!canManageSso(input.callerRole)) {
      return { ok: false, status: 403, reason: "FORBIDDEN_SSO_ADMIN_ONLY" };
    }
    const normalizedDomain = input.domain.trim().toLowerCase();
    if (!normalizedDomain || !normalizedDomain.includes(".")) {
      return { ok: false, reason: "INVALID_DOMAIN" };
    }
    if (this.providers.has(input.providerId)) {
      return { ok: false, reason: "PROVIDER_ALREADY_EXISTS" };
    }
    if (this.domains.has(normalizedDomain)) {
      return { ok: false, reason: "DOMAIN_ALREADY_CLAIMED" };
    }

    const provider: SsoProviderConfig = Object.freeze({
      providerId: input.providerId,
      organizationId: input.organizationId,
      protocol: input.protocol,
      domain: normalizedDomain,
      // Fail closed: DNS/ownership domain verification required before sign-in/linking works.
      domainVerified: input.domainVerified ?? false,
      issuer: input.issuer,
      callbackUri: `/sso/callback/${input.providerId}`,
      defaultRole: input.defaultRole ?? "viewer",
      enabled: input.enabled ?? true,
      createdAt: input.nowIso ?? new Date().toISOString(),
    });

    this.providers.set(provider.providerId, provider);
    this.domains.set(normalizedDomain, provider.providerId);
    return { ok: true, provider };
  }

  verifyProviderDomain(
    callerRole: SsoAdminRole,
    providerId: string
  ): { readonly ok: true; readonly provider: SsoProviderConfig } | { readonly ok: false; readonly status?: 403; readonly reason: "FORBIDDEN_SSO_ADMIN_ONLY" | "SSO_PROVIDER_NOT_FOUND" } {
    if (!canManageSso(callerRole)) {
      return { ok: false, status: 403, reason: "FORBIDDEN_SSO_ADMIN_ONLY" };
    }
    const existing = this.providers.get(providerId);
    if (!existing) return { ok: false, reason: "SSO_PROVIDER_NOT_FOUND" };
    const updated = Object.freeze({ ...existing, domainVerified: true });
    this.providers.set(providerId, updated);
    return { ok: true, provider: updated };
  }

  setProviderEnabled(
    callerRole: SsoAdminRole,
    providerId: string,
    enabled: boolean
  ): { readonly ok: true } | { readonly ok: false; readonly status?: 403; readonly reason: "FORBIDDEN_SSO_ADMIN_ONLY" | "SSO_PROVIDER_NOT_FOUND" } {
    if (!canManageSso(callerRole)) {
      return { ok: false, status: 403, reason: "FORBIDDEN_SSO_ADMIN_ONLY" };
    }
    const existing = this.providers.get(providerId);
    if (!existing) return { ok: false, reason: "SSO_PROVIDER_NOT_FOUND" };
    this.providers.set(providerId, Object.freeze({ ...existing, enabled }));
    return { ok: true };
  }

  /** Deletes/unlinks one SSO provider (owner/admin only) and releases its claimed domain. */
  deleteProvider(
    callerRole: SsoAdminRole,
    providerId: string
  ): { readonly ok: true } | { readonly ok: false; readonly status?: 403; readonly reason: "FORBIDDEN_SSO_ADMIN_ONLY" | "SSO_PROVIDER_NOT_FOUND" } {
    if (!canManageSso(callerRole)) {
      return { ok: false, status: 403, reason: "FORBIDDEN_SSO_ADMIN_ONLY" };
    }
    const existing = this.providers.get(providerId);
    if (!existing) return { ok: false, reason: "SSO_PROVIDER_NOT_FOUND" };
    this.providers.delete(providerId);
    this.domains.delete(existing.domain);
    return { ok: true };
  }

  /** Removes all `ssoProvider` records for a deleted organization (offboarding hook). */
  deleteOrganizationProviders(organizationId: string): number {
    let removed = 0;
    for (const [providerId, provider] of this.providers.entries()) {
      if (provider.organizationId === organizationId) {
        this.providers.delete(providerId);
        this.domains.delete(provider.domain);
        removed += 1;
      }
    }
    return removed;
  }

  /**
   * Authenticates an OIDC/SAML assertion strictly into the provider's bound organization.
   * Requires verified domain and non-empty `externalSubject` (`sub` / `NameID`).
   */
  authenticateAssertion(assertion: SsoAssertionInput): SsoSignInResult {
    const provider = this.providers.get(assertion.providerId);
    if (!provider) {
      return { ok: false, reason: "SSO_PROVIDER_NOT_FOUND" };
    }
    if (!provider.enabled) {
      return { ok: false, reason: "SSO_PROVIDER_DISABLED" };
    }
    if (!provider.domainVerified) {
      return { ok: false, reason: "SSO_DOMAIN_NOT_VERIFIED" };
    }
    const subject = assertion.externalSubject.trim();
    if (!subject) {
      return { ok: false, reason: "SSO_SUBJECT_REQUIRED" };
    }

    const emailParts = assertion.email.trim().toLowerCase().split("@");
    const emailDomain = emailParts.length === 2 ? emailParts[1] : undefined;
    if (!emailDomain || emailDomain !== provider.domain) {
      return { ok: false, reason: "SSO_DOMAIN_MISMATCH" };
    }

    if (
      assertion.targetOrganizationId !== undefined &&
      assertion.targetOrganizationId !== provider.organizationId
    ) {
      return { ok: false, reason: "SSO_ORGANIZATION_MISMATCH" };
    }

    return {
      ok: true,
      organizationId: provider.organizationId,
      providerId: provider.providerId,
      protocol: provider.protocol,
      // Canonical identity key: providerId + OIDC sub / SAML NameID (never email alone).
      identityKey: `${provider.providerId}:${subject}`,
      email: assertion.email.trim().toLowerCase(),
      assignedRole: provider.defaultRole,
      externalSubject: subject,
    };
  }

  listForOrganization(organizationId: string): readonly SsoProviderConfig[] {
    return [...this.providers.values()].filter((p) => p.organizationId === organizationId);
  }
}

export interface SandboxProposalSeed {
  readonly proposalId: string;
  readonly companyId: typeof SANDBOX_TENANT_ID;
  readonly title: string;
  readonly currency: "USD";
  readonly amountMinor: string;
  readonly status: "draft" | "awaiting_approval";
  readonly isSynthetic: true;
}

const DEFAULT_SANDBOX_SEEDS: readonly SandboxProposalSeed[] = Object.freeze([
  {
    proposalId: "sbx-prop-001",
    companyId: SANDBOX_TENANT_ID,
    title: "Northwind Bakeries Storefront Redesign (Synthetic)",
    currency: "USD",
    amountMinor: "330000",
    status: "awaiting_approval",
    isSynthetic: true,
  },
  {
    proposalId: "sbx-prop-002",
    companyId: SANDBOX_TENANT_ID,
    title: "Sample SaaS Analytics MVP (Synthetic)",
    currency: "USD",
    amountMinor: "480000",
    status: "draft",
    isSynthetic: true,
  },
]);

export class SandboxTenantStore {
  private proposals: SandboxProposalSeed[] = [...DEFAULT_SANDBOX_SEEDS];
  private lastResetAt: string;

  constructor(initialResetIso = new Date().toISOString()) {
    this.lastResetAt = initialResetIso;
  }

  /** Hard guard: sandbox sessions may NEVER read real customer tenant data. */
  attemptReadTenant(
    targetCompanyId: string
  ): { readonly ok: true } | { readonly ok: false; readonly reason: "SANDBOX_CANNOT_ACCESS_CUSTOMER_DATA" } {
    if (targetCompanyId !== SANDBOX_TENANT_ID) {
      return { ok: false, reason: "SANDBOX_CANNOT_ACCESS_CUSTOMER_DATA" };
    }
    return { ok: true };
  }

  /** Hard guard: sandbox sessions may NEVER write to real customer tenant data. */
  attemptWriteTenant(
    targetCompanyId: string
  ): { readonly ok: true } | { readonly ok: false; readonly reason: "SANDBOX_CANNOT_ACCESS_CUSTOMER_DATA" } {
    if (targetCompanyId !== SANDBOX_TENANT_ID) {
      return { ok: false, reason: "SANDBOX_CANNOT_ACCESS_CUSTOMER_DATA" };
    }
    return { ok: true };
  }

  listProposals(): readonly SandboxProposalSeed[] {
    return [...this.proposals];
  }

  addTrialProposal(input: {
    readonly title: string;
    readonly amountMinor: string;
  }): SandboxProposalSeed {
    const created: SandboxProposalSeed = Object.freeze({
      proposalId: `sbx-trial-${randomUUID().slice(0, 8)}`,
      companyId: SANDBOX_TENANT_ID,
      title: input.title,
      currency: "USD",
      amountMinor: input.amountMinor,
      status: "draft",
      isSynthetic: true,
    });
    this.proposals.push(created);
    return created;
  }

  /**
   * Nightly scheduled reset (Cloudflare Cron target: 02:00 UTC / 07:00 PKT).
   * Removes all prospect mutations and restores clean synthetic seed fixtures
   * without touching any customer organization.
   */
  resetNightly(nowIso = new Date().toISOString()): {
    readonly removedCount: number;
    readonly restoredCount: number;
    readonly resetAt: string;
  } {
    const removedCount = this.proposals.length;
    this.proposals = [...DEFAULT_SANDBOX_SEEDS];
    this.lastResetAt = nowIso;
    return {
      removedCount,
      restoredCount: this.proposals.length,
      resetAt: this.lastResetAt,
    };
  }

  getLastResetAt(): string {
    return this.lastResetAt;
  }
}

import type { TenantContext } from "../dsor/types.js";

/**
 * Better Auth + Organization Plugin role model for ScopeBrim.
 * Note: DSoR's Role type uses `owner | estimator | viewer`; `reviewer` maps to
 * `estimator` for approval/draft authority while preserving clear UI semantics.
 */
export type OrgRole = "owner" | "reviewer" | "viewer";

export type ActionPermission =
  | "proposal:read"
  | "proposal:draft"
  | "proposal:approve"
  | "workflow:start"
  | "member:invite"
  | "member:remove"
  | "settings:write";

/** Single role-permission table checked in code before every tool & Workflow start. */
export const ROLE_PERMISSIONS: Readonly<Record<OrgRole, readonly ActionPermission[]>> = {
  viewer: ["proposal:read"],
  reviewer: ["proposal:read", "proposal:draft", "proposal:approve", "workflow:start"],
  owner: [
    "proposal:read",
    "proposal:draft",
    "proposal:approve",
    "workflow:start",
    "member:invite",
    "member:remove",
    "settings:write",
  ],
};

/** Reference SQL schema created by Better Auth + Organization Plugin in Neon. */
export const BETTER_AUTH_ORG_TABLES_SQL = `
-- Tables created by Better Auth + organization plugin (stored in our Neon DB):
-- 1. user         (id, email, name, email_verified)
-- 2. session      (id, user_id, active_organization_id, expires_at)
-- 3. account      (id, user_id, provider_id, password_hash / oauth tokens)
-- 4. organization (id, name, slug, created_at)
-- 5. member       (id, organization_id, user_id, role IN ('owner','reviewer','viewer'))
-- 6. invitation   (id, organization_id, email, role, status, expires_at)
`.trim();

export interface VerifiedSession {
  readonly userId: string;
  readonly activeOrganizationId: string | null;
}

export interface MembershipRecord {
  readonly organizationId: string;
  readonly userId: string;
  readonly role: OrgRole;
  readonly active: boolean;
}

export interface MembershipLookup {
  getMembership(organizationId: string, userId: string): Promise<MembershipRecord | null>;
}

export type ResolveTenantResult =
  | { readonly ok: true; readonly ctx: TenantContext; readonly orgRole: OrgRole }
  | { readonly ok: false; readonly status: 401 | 403; readonly reason: string };

/**
 * Single Tenant Module — the FIRST check on every door (API, Approval Link, WhatsApp, MCP).
 * Order (matches Step 20 Q10):
 *   1. Verify session (userId + activeOrganizationId).
 *   2. Re-check membership & FRESH role in the database (catches removals/downgrades immediately).
 *   3. Check role against ROLE_PERMISSIONS in code.
 *   4. Return TenantContext for DSoR / Neon transaction `set_config('app.company_id', ...)`.
 *
 * Notice: NEVER accepts a companyId from request body, URL, headers, or document text!
 */
export async function resolveTenantContext(
  session: VerifiedSession | null,
  lookup: MembershipLookup,
  requiredPermission: ActionPermission
): Promise<ResolveTenantResult> {
  if (!session || !session.userId.trim()) {
    return { ok: false, status: 401, reason: "UNAUTHENTICATED" };
  }
  if (!session.activeOrganizationId || !session.activeOrganizationId.trim()) {
    return { ok: false, status: 403, reason: "NO_ACTIVE_ORGANIZATION" };
  }

  const membership = await lookup.getMembership(session.activeOrganizationId, session.userId);
  if (!membership || !membership.active) {
    return { ok: false, status: 403, reason: "MEMBERSHIP_REVOKED_OR_MISSING" };
  }

  const allowed = ROLE_PERMISSIONS[membership.role].includes(requiredPermission);
  if (!allowed) {
    return {
      ok: false,
      status: 403,
      reason: `ROLE_FORBIDDEN: ${membership.role} lacks ${requiredPermission}`,
    };
  }

  const dsorRole = membership.role === "owner" ? "owner" : membership.role === "reviewer" ? "estimator" : "viewer";

  return {
    ok: true,
    orgRole: membership.role,
    ctx: {
      companyId: membership.organizationId,
      userId: membership.userId,
      role: dsorRole,
      verifiedToken: true,
    },
  };
}

/**
 * Simple in-memory organization store for offline Better Auth org/invite/removal tests.
 */
export class InMemoryOrgStore implements MembershipLookup {
  private readonly members = new Map<string, MembershipRecord>();

  private key(orgId: string, userId: string): string {
    return `${orgId}:${userId}`;
  }

  addMember(organizationId: string, userId: string, role: OrgRole): void {
    this.members.set(this.key(organizationId, userId), {
      organizationId,
      userId,
      role,
      active: true,
    });
  }

  removeMember(organizationId: string, userId: string): void {
    const existing = this.members.get(this.key(organizationId, userId));
    if (existing) {
      this.members.set(this.key(organizationId, userId), { ...existing, active: false });
    }
  }

  async getMembership(organizationId: string, userId: string): Promise<MembershipRecord | null> {
    return this.members.get(this.key(organizationId, userId)) ?? null;
  }
}

/**
 * Guards `/api/v1/proposals` — rejects spoofed companyId in request body or header.
 */
export function rejectUntrustedCompanyOverride(
  sessionOrgId: string,
  untrustedRequestedCompanyId?: string
): { allowed: true } | { allowed: false; reason: string } {
  if (untrustedRequestedCompanyId && untrustedRequestedCompanyId !== sessionOrgId) {
    return { allowed: false, reason: "CROSS_TENANT_OVERRIDE_REFUSED" };
  }
  return { allowed: true };
}

import { describe, expect, it } from "vitest";
import {
  BETTER_AUTH_SSO_PLUGIN_SPEC,
  SANDBOX_TENANT_ID,
  SandboxTenantStore,
  SsoProviderRegistry,
} from "../../src/auth/sso-and-sandbox.js";

describe("Step 47 — Better Auth SSO (OIDC/SAML) & Nightly-Reset Sandbox", () => {
  it("enforces @better-auth/sso security defaults and admits verified OIDC users strictly into their org", () => {
    expect(BETTER_AUTH_SSO_PLUGIN_SPEC.domainVerification.enabled).toBe(true);
    expect(BETTER_AUTH_SSO_PLUGIN_SPEC.accountLinking.requireLocalEmailVerified).toBe(true);
    expect(BETTER_AUTH_SSO_PLUGIN_SPEC.identityKey).toEqual(["providerId", "externalSubject"]);
    expect(BETTER_AUTH_SSO_PLUGIN_SPEC.callbackUriTemplate).toBe("/sso/callback/{providerId}");
    expect(BETTER_AUTH_SSO_PLUGIN_SPEC.supportedProtocols).toEqual(["oidc", "saml"]);
    expect(BETTER_AUTH_SSO_PLUGIN_SPEC.organizationProvisioning.allowCrossOrgClaimOverride).toBe(false);

    const sso = new SsoProviderRegistry();
    // Non-owner/non-admin receives 403
    const forbidden = sso.registerProvider({
      callerRole: "reviewer",
      providerId: "alpha-oidc",
      organizationId: "org-alpha",
      protocol: "oidc",
      domain: "alpha.example",
      issuer: "https://idp.alpha.example",
    });
    expect(forbidden).toEqual({ ok: false, status: 403, reason: "FORBIDDEN_SSO_ADMIN_ONLY" });

    // Owner registers provider (starts unverified -> fail closed)
    const reg = sso.registerProvider({
      callerRole: "owner",
      providerId: "alpha-oidc",
      organizationId: "org-alpha",
      protocol: "oidc",
      domain: "alpha.example",
      issuer: "https://idp.alpha.example",
      defaultRole: "reviewer",
    });
    expect(reg.ok).toBe(true);
    if (reg.ok) {
      expect(reg.provider.callbackUri).toBe("/sso/callback/alpha-oidc");
      expect(reg.provider.domainVerified).toBe(false);
    }

    // Unverified domain is blocked before sign-in/linking
    expect(
      sso.authenticateAssertion({
        providerId: "alpha-oidc",
        email: "member@alpha.example",
        externalSubject: "sub-alpha-01",
      })
    ).toEqual({ ok: false, reason: "SSO_DOMAIN_NOT_VERIFIED" });

    // Verify domain as admin -> sign-in succeeds with canonical providerId:subject key
    expect(sso.verifyProviderDomain("viewer", "alpha-oidc")).toEqual({
      ok: false,
      status: 403,
      reason: "FORBIDDEN_SSO_ADMIN_ONLY",
    });
    expect(sso.verifyProviderDomain("admin", "alpha-oidc").ok).toBe(true);

    const signIn = sso.authenticateAssertion({
      providerId: "alpha-oidc",
      email: "member@alpha.example",
      externalSubject: "sub-alpha-01",
      targetOrganizationId: "org-alpha",
    });
    expect(signIn).toEqual({
      ok: true,
      organizationId: "org-alpha",
      providerId: "alpha-oidc",
      protocol: "oidc",
      identityKey: "alpha-oidc:sub-alpha-01",
      email: "member@alpha.example",
      assignedRole: "reviewer",
      externalSubject: "sub-alpha-01",
    });

    // Identity keyed by providerId + subject (never email alone)
    const secondSubject = sso.authenticateAssertion({
      providerId: "alpha-oidc",
      email: "member@alpha.example",
      externalSubject: "sub-alpha-02",
    });
    expect(secondSubject.ok && signIn.ok && secondSubject.identityKey !== signIn.identityKey).toBe(true);
  });

  it("blocks SAML/OIDC cross-company claims, wrong domains, disabled providers, duplicate domains, and cleans up on org deletion", () => {
    const sso = new SsoProviderRegistry();
    sso.registerProvider({
      callerRole: "owner",
      providerId: "alpha-oidc",
      organizationId: "org-alpha",
      protocol: "oidc",
      domain: "alpha.example",
      issuer: "https://idp.alpha.example",
      domainVerified: true,
    });
    sso.registerProvider({
      callerRole: "owner",
      providerId: "beta-saml",
      organizationId: "org-beta",
      protocol: "saml",
      domain: "beta.example",
      issuer: "https://sso.beta.example/metadata",
      domainVerified: true,
    });

    // Duplicate domain claim refused
    expect(
      sso.registerProvider({
        callerRole: "owner",
        providerId: "evil-oidc",
        organizationId: "org-gamma",
        protocol: "oidc",
        domain: "ALPHA.EXAMPLE",
        issuer: "https://evil.example",
      })
    ).toEqual({ ok: false, reason: "DOMAIN_ALREADY_CLAIMED" });

    // User from Beta's SAML IdP attempting to enter Alpha -> BLOCKED
    expect(
      sso.authenticateAssertion({
        providerId: "beta-saml",
        email: "user@beta.example",
        externalSubject: "saml-beta-99",
        targetOrganizationId: "org-alpha",
      })
    ).toEqual({ ok: false, reason: "SSO_ORGANIZATION_MISMATCH" });

    // Wrong email domain -> BLOCKED
    expect(
      sso.authenticateAssertion({
        providerId: "alpha-oidc",
        email: "outsider@other.example",
        externalSubject: "sub-x",
      })
    ).toEqual({ ok: false, reason: "SSO_DOMAIN_MISMATCH" });

    // Non-owner cannot disable or delete
    expect(sso.setProviderEnabled("reviewer", "alpha-oidc", false)).toEqual({
      ok: false,
      status: 403,
      reason: "FORBIDDEN_SSO_ADMIN_ONLY",
    });
    expect(sso.deleteProvider("viewer", "alpha-oidc")).toEqual({
      ok: false,
      status: 403,
      reason: "FORBIDDEN_SSO_ADMIN_ONLY",
    });

    // Disabled provider -> BLOCKED
    expect(sso.setProviderEnabled("owner", "alpha-oidc", false)).toEqual({ ok: true });
    expect(
      sso.authenticateAssertion({
        providerId: "alpha-oidc",
        email: "member@alpha.example",
        externalSubject: "sub-alpha-01",
      })
    ).toEqual({ ok: false, reason: "SSO_PROVIDER_DISABLED" });

    // Org offboarding removes/unlinks ssoProvider records cleanly
    expect(sso.deleteOrganizationProviders("org-alpha")).toBe(1);
    expect(sso.listForOrganization("org-alpha")).toHaveLength(0);
    expect(sso.listForOrganization("org-beta")).toHaveLength(1);
  });

  it("blocks sandbox reads AND writes against customer tenants and resets nightly to clean synthetic seeds", () => {
    const sandbox = new SandboxTenantStore("2026-12-30T02:00:00.000Z");
    expect(sandbox.listProposals()).toHaveLength(2);
    expect(sandbox.listProposals().every((p) => p.isSynthetic && p.companyId === SANDBOX_TENANT_ID)).toBe(true);

    // Sandbox CANNOT read OR write any real customer tenant
    expect(sandbox.attemptReadTenant("org-real-customer")).toEqual({
      ok: false,
      reason: "SANDBOX_CANNOT_ACCESS_CUSTOMER_DATA",
    });
    expect(sandbox.attemptWriteTenant("org-real-customer")).toEqual({
      ok: false,
      reason: "SANDBOX_CANNOT_ACCESS_CUSTOMER_DATA",
    });
    expect(sandbox.attemptReadTenant(SANDBOX_TENANT_ID)).toEqual({ ok: true });
    expect(sandbox.attemptWriteTenant(SANDBOX_TENANT_ID)).toEqual({ ok: true });

    // Prospect adds trial proposal, then nightly reset restores exact clean fixtures
    sandbox.addTrialProposal({ title: "Prospect Trial Proposal", amountMinor: "99000" });
    expect(sandbox.listProposals()).toHaveLength(3);

    const reset = sandbox.resetNightly("2026-12-31T02:00:00.000Z");
    expect(reset).toEqual({
      removedCount: 3,
      restoredCount: 2,
      resetAt: "2026-12-31T02:00:00.000Z",
    });
    expect(sandbox.listProposals()).toHaveLength(2);
    expect(sandbox.listProposals().every((p) => p.isSynthetic)).toBe(true);
  });
});

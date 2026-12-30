import { describe, expect, it } from "vitest";
import worker, {
  ProposalBriefInputSchema,
  ScopeBrimWorkerDO,
  buildAllowlistedSpan,
  createScopeBrimMcpServer,
  handleWorkerRequest,
  signSessionToken,
  verifySessionToken,
} from "../src/index.js";

const TEST_SECRET = "test-only-better-auth-secret-32-chars-min";
const FAKE_DB_URL = "postgresql://user:pass@ep-test.example.neon.tech/neondb";

const mockDeps = {
  checkDatabase: async () => ({ ok: true, latencyMs: 12 }),
  checkLiveMembership: async (_dbUrl: string, _companyId: string, userId: string) =>
    userId === "user-revoked" ? { role: "reviewer" as const, active: false } : { role: "reviewer" as const, active: true },
  listTenantProposals: async (_dbUrl: string, companyId: string) => [
    {
      proposal_id: `prop-${companyId}-1`,
      client_ref: "client-01",
      title: "Next.js Storefront",
      currency: "USD",
      amount_minor: "330000",
      status: "draft",
    },
  ],
};

describe("Worker Entrypoint (cloudflare.config.ts main: src/index.ts)", () => {
  it("validates brief schema with Zod 4, constructs MCP SDK server, and strips PII in allowlisted spans", () => {
    expect(
      ProposalBriefInputSchema.safeParse({
        clientRef: "client-01",
        title: "E-commerce Rebuild",
        currency: "USD",
        amountMinor: "330000",
      }).success
    ).toBe(true);
    expect(
      ProposalBriefInputSchema.safeParse({
        clientRef: "client-01",
        title: "Bad Money",
        currency: "USD",
        amountMinor: "33.50",
      }).success
    ).toBe(false);
    expect(createScopeBrimMcpServer()).toBeDefined();

    const span = buildAllowlistedSpan("sb-corr-1234", "mcp.tools.call", {
      company_id: "org-alpha",
      tool_name: "scopebrim_validate_brief_quote",
      rawBrief: "SECRET CLIENT EMAIL owner@secret.example",
    });
    expect(span.attributes).toEqual({
      company_id: "org-alpha",
      tool_name: "scopebrim_validate_brief_quote",
    });
  });

  it("returns 200 on /healthz with live DB check + correlationId and publishes OAuth metadata", async () => {
    const health = await handleWorkerRequest(
      new Request("https://scopebrim.example/healthz"),
      { DATABASE_URL: FAKE_DB_URL, BETTER_AUTH_SECRET: TEST_SECRET, ENVIRONMENT: "production" },
      mockDeps
    );
    expect(health.status).toBe(200);
    expect(health.headers.get("x-correlation-id")).toMatch(/^sb-/);
    const healthJson = (await health.json()) as {
      ok: boolean;
      databaseConfigured: boolean;
      databaseConnected: boolean;
      authConfigured: boolean;
      mcpProtocol: string;
    };
    expect(healthJson.ok).toBe(true);
    expect(healthJson.databaseConfigured).toBe(true);
    expect(healthJson.databaseConnected).toBe(true);
    expect(healthJson.authConfigured).toBe(true);
    expect(healthJson.mcpProtocol).toBe("jsonrpc-2.0");

    const oauth = await handleWorkerRequest(
      new Request("https://scopebrim.example/.well-known/oauth-protected-resource")
    );
    expect(oauth.status).toBe(200);
    const oauthJson = (await oauth.json()) as { resource: string; bearer_methods_supported: string[] };
    expect(oauthJson.resource).toBe("https://scopebrim.example/mcp");
    expect(oauthJson.bearer_methods_supported).toContain("header");
  });

  it("refuses missing, forged, and expired Bearer tokens with 401 and returns 404 on unknown paths", async () => {
    const mcp = await worker.fetch(new Request("https://scopebrim.example/mcp", { method: "POST" }), {
      BETTER_AUTH_SECRET: TEST_SECRET,
    });
    expect(mcp.status).toBe(401);
    expect(mcp.headers.get("www-authenticate")).toContain("oauth-protected-resource");

    const forged = await worker.fetch(
      new Request("https://scopebrim.example/mcp", {
        method: "POST",
        headers: { authorization: "Bearer v1.fake.sig" },
      }),
      { BETTER_AUTH_SECRET: TEST_SECRET }
    );
    expect(forged.status).toBe(401);

    const expiredToken = await signSessionToken(
      { sub: "user-a", orgId: "org-alpha", role: "owner", scopes: ["proposal:read"], exp: Date.now() - 10_000 },
      TEST_SECRET
    );
    const expiredRes = await worker.fetch(
      new Request("https://scopebrim.example/api/v1/proposals", {
        headers: { authorization: `Bearer ${expiredToken}` },
      }),
      { BETTER_AUTH_SECRET: TEST_SECRET }
    );
    expect(expiredRes.status).toBe(401);

    const unknown = await worker.fetch(new Request("https://scopebrim.example/unknown"), {});
    expect(unknown.status).toBe(404);

    const doHealth = await new ScopeBrimWorkerDO().fetch(new Request("https://do/healthz"));
    expect(doHealth.status).toBe(200);
  });

  it("dispatches live JSON-RPC /mcp tools (Zod 4 quote validation + tenant proposals) and blocks 403 overrides", async () => {
    const token = await signSessionToken(
      {
        sub: "user-alpha",
        orgId: "org-alpha",
        role: "reviewer",
        scopes: ["proposal:read", "proposal:approve"],
        exp: Date.now() + 60_000,
      },
      TEST_SECRET
    );
    expect((await verifySessionToken(token, TEST_SECRET)).ok).toBe(true);

    const env = { DATABASE_URL: FAKE_DB_URL, BETTER_AUTH_SECRET: TEST_SECRET };

    // 1. JSON-RPC initialize & tools/list
    const initRes = await handleWorkerRequest(
      new Request("https://scopebrim.example/mcp", {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }),
      }),
      env,
      mockDeps
    );
    expect(initRes.status).toBe(200);
    const initBody = (await initRes.json()) as { result: { serverInfo: { name: string } } };
    expect(initBody.result.serverInfo.name).toBe("scopebrim");

    // 2. JSON-RPC tools/call with valid Zod 4 quote vs invalid decimal quote
    const validCall = await handleWorkerRequest(
      new Request("https://scopebrim.example/mcp", {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 2,
          method: "tools/call",
          params: {
            name: "scopebrim_validate_brief_quote",
            arguments: { clientRef: "c-1", title: "Agency Portal", currency: "USD", amountMinor: "250000" },
          },
        }),
      }),
      env,
      mockDeps
    );
    expect(validCall.status).toBe(200);
    const validJson = (await validCall.json()) as { result: { content: Array<{ text: string }> } };
    expect(JSON.parse(validJson.result.content[0]!.text).companyId).toBe("org-alpha");

    const invalidCall = await handleWorkerRequest(
      new Request("https://scopebrim.example/mcp", {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 3,
          method: "tools/call",
          params: {
            name: "scopebrim_validate_brief_quote",
            arguments: { clientRef: "c-1", title: "Bad", currency: "EUR", amountMinor: "10.50" },
          },
        }),
      }),
      env,
      mockDeps
    );
    const invalidJson = (await invalidCall.json()) as { error: { code: number } };
    expect(invalidJson.error.code).toBe(-32602);

    // 3. /api/v1/proposals reads tenant-scoped proposals from Neon query dep
    const apiOk = await handleWorkerRequest(
      new Request("https://scopebrim.example/api/v1/proposals", {
        headers: { authorization: `Bearer ${token}` },
      }),
      env,
      mockDeps
    );
    expect(apiOk.status).toBe(200);
    const apiJson = (await apiOk.json()) as { companyId: string; proposals: Array<{ proposal_id: string }> };
    expect(apiJson.companyId).toBe("org-alpha");
    expect(apiJson.proposals[0]?.proposal_id).toBe("prop-org-alpha-1");

    // 4. Cross-tenant override attempt via query param or header MUST fail with 403
    const overrideQuery = await handleWorkerRequest(
      new Request("https://scopebrim.example/api/v1/proposals?company_id=org-beta", {
        headers: { authorization: `Bearer ${token}` },
      }),
      env,
      mockDeps
    );
    expect(overrideQuery.status).toBe(403);

    const overrideHeader = await handleWorkerRequest(
      new Request("https://scopebrim.example/mcp", {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "x-company-id": "org-beta" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 4, method: "tools/list" }),
      }),
      env,
      mockDeps
    );
    expect(overrideHeader.status).toBe(403);

    // 5. Revoked member with an otherwise valid unexpired token MUST fail closed with 403 immediately
    const revokedTok = await signSessionToken(
      {
        sub: "user-revoked",
        orgId: "org-alpha",
        role: "reviewer",
        scopes: ["proposal:read"],
        exp: Date.now() + 60_000,
      },
      TEST_SECRET
    );
    const revokedRes = await handleWorkerRequest(
      new Request("https://scopebrim.example/api/v1/proposals", {
        headers: { authorization: `Bearer ${revokedTok}` },
      }),
      env,
      mockDeps
    );
    expect(revokedRes.status).toBe(403);
  });
});

import { describe, expect, it } from "vitest";
import worker, {
  ProposalBriefInputSchema,
  ScopeBrimWorkerDO,
  buildAllowlistedSpan,
  createScopeBrimMcpServer,
  deriveAuthorizePasscode,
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

  it("supports OAuth 2.1 RFC 8414 discovery, RFC 7591 DCR, PKCE S256 sign-in/token exchange, and fail-closed guards", async () => {
    const env = { DATABASE_URL: FAKE_DB_URL, BETTER_AUTH_SECRET: TEST_SECRET };

    // 1. RFC 8414 + path-specific RFC 9728 metadata
    const asMeta = await handleWorkerRequest(
      new Request("https://scopebrim.example/.well-known/oauth-authorization-server"),
      env,
      mockDeps
    );
    expect(asMeta.status).toBe(200);
    const asJson = (await asMeta.json()) as {
      authorization_endpoint: string;
      token_endpoint: string;
      registration_endpoint: string;
      code_challenge_methods_supported: string[];
    };
    expect(asJson.authorization_endpoint).toBe("https://scopebrim.example/oauth/authorize");
    expect(asJson.token_endpoint).toBe("https://scopebrim.example/oauth/token");
    expect(asJson.registration_endpoint).toBe("https://scopebrim.example/oauth/register");
    expect(asJson.code_challenge_methods_supported).toContain("S256");

    const prMcp = await handleWorkerRequest(
      new Request("https://scopebrim.example/.well-known/oauth-protected-resource/mcp"),
      env,
      mockDeps
    );
    expect(prMcp.status).toBe(200);

    // 2. Dynamic Client Registration refuses insecure HTTP non-localhost URIs and registers valid HTTPS client
    const badDcr = await handleWorkerRequest(
      new Request("https://scopebrim.example/oauth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ client_name: "Bad", redirect_uris: ["http://evil.example/cb"] }),
      }),
      env,
      mockDeps
    );
    expect(badDcr.status).toBe(400);

    const redirectUri = "https://claude.ai/api/mcp/auth_callback";
    const dcrRes = await handleWorkerRequest(
      new Request("https://scopebrim.example/oauth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ client_name: "Claude Web", redirect_uris: [redirectUri] }),
      }),
      env,
      mockDeps
    );
    expect(dcrRes.status).toBe(201);
    const dcr = (await dcrRes.json()) as { client_id: string };
    expect(dcr.client_id).toMatch(/^dcr1\./);

    // Prepare PKCE S256 verifier + challenge
    const codeVerifier = "scopebrim-pkce-verifier-string-with-at-least-43-characters-0001";
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(codeVerifier)));
    let bin = "";
    for (let i = 0; i < digest.length; i += 1) bin += String.fromCharCode(digest[i]!);
    const codeChallenge = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");

    // 3. GET /oauth/authorize refuses unregistered redirect_uri and renders CSP-hardened HTML on valid request
    const badRedirect = await handleWorkerRequest(
      new Request(
        `https://scopebrim.example/oauth/authorize?response_type=code&client_id=${encodeURIComponent(dcr.client_id)}&redirect_uri=${encodeURIComponent("https://evil.example/cb")}&code_challenge=${codeChallenge}&code_challenge_method=S256`
      ),
      env,
      mockDeps
    );
    expect(badRedirect.status).toBe(400);

    const authGet = await handleWorkerRequest(
      new Request(
        `https://scopebrim.example/oauth/authorize?response_type=code&client_id=${encodeURIComponent(dcr.client_id)}&redirect_uri=${encodeURIComponent(redirectUri)}&state=st-99&code_challenge=${codeChallenge}&code_challenge_method=S256&scope=proposal:read`
      ),
      env,
      mockDeps
    );
    expect(authGet.status).toBe(200);
    expect(authGet.headers.get("x-frame-options")).toBe("DENY");
    expect(authGet.headers.get("content-security-policy")).toContain("form-action 'self' https://claude.ai");
    expect(await authGet.text()).toContain("Authorize ScopeBrim MCP");

    // 4. POST /oauth/authorize refuses wrong passcode (401) and revoked member (403)
    const wrongPass = await handleWorkerRequest(
      new Request("https://scopebrim.example/oauth/authorize", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          response_type: "code",
          client_id: dcr.client_id,
          redirect_uri: redirectUri,
          state: "st-99",
          code_challenge: codeChallenge,
          code_challenge_method: "S256",
          scope: "proposal:read",
          org_id: "org-scopebrim-sandbox",
          user_id: "usr-sandbox-owner",
          passcode: "wrong-passcode",
        }).toString(),
      }),
      env,
      mockDeps
    );
    expect(wrongPass.status).toBe(401);

    const validPasscode = await deriveAuthorizePasscode(TEST_SECRET);
    const revokedAuth = await handleWorkerRequest(
      new Request("https://scopebrim.example/oauth/authorize", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          response_type: "code",
          client_id: dcr.client_id,
          redirect_uri: redirectUri,
          state: "st-99",
          code_challenge: codeChallenge,
          code_challenge_method: "S256",
          scope: "proposal:read",
          org_id: "org-scopebrim-sandbox",
          user_id: "user-revoked",
          passcode: validPasscode,
        }).toString(),
      }),
      env,
      mockDeps
    );
    expect(revokedAuth.status).toBe(403);

    // 5. Valid POST /oauth/authorize redirects 302 with signed authorization code
    const okAuth = await handleWorkerRequest(
      new Request("https://scopebrim.example/oauth/authorize", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          response_type: "code",
          client_id: dcr.client_id,
          redirect_uri: redirectUri,
          state: "st-99",
          code_challenge: codeChallenge,
          code_challenge_method: "S256",
          scope: "proposal:read proposal:draft",
          org_id: "org-scopebrim-sandbox",
          user_id: "usr-sandbox-owner",
          passcode: validPasscode,
        }).toString(),
      }),
      env,
      mockDeps
    );
    expect(okAuth.status).toBe(302);
    const loc = new URL(okAuth.headers.get("location")!);
    expect(loc.searchParams.get("state")).toBe("st-99");
    const code = loc.searchParams.get("code")!;
    expect(code).toMatch(/^code1\./);

    // 6. POST /oauth/token rejects tampered PKCE verifier and issues Bearer token on valid verifier
    const badPkce = await handleWorkerRequest(
      new Request("https://scopebrim.example/oauth/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          code_verifier: "wrong-verifier-string-that-is-also-at-least-43-characters-long",
          client_id: dcr.client_id,
          redirect_uri: redirectUri,
        }).toString(),
      }),
      env,
      mockDeps
    );
    expect(badPkce.status).toBe(400);

    const tokenRes = await handleWorkerRequest(
      new Request("https://scopebrim.example/oauth/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          code_verifier: codeVerifier,
          client_id: dcr.client_id,
          redirect_uri: redirectUri,
        }).toString(),
      }),
      env,
      mockDeps
    );
    expect(tokenRes.status).toBe(200);
    const tokenJson = (await tokenRes.json()) as { access_token: string; token_type: string };
    expect(tokenJson.token_type).toBe("Bearer");

    // 7. Use exchanged OAuth Bearer token for MCP notifications, risk triage, XSS-escaped review screen, & resources
    const notif = await handleWorkerRequest(
      new Request("https://scopebrim.example/mcp", {
        method: "POST",
        headers: { authorization: `Bearer ${tokenJson.access_token}`, "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
      }),
      env,
      mockDeps
    );
    expect(notif.status).toBe(202);

    const triage = await handleWorkerRequest(
      new Request("https://scopebrim.example/mcp", {
        method: "POST",
        headers: { authorization: `Bearer ${tokenJson.access_token}`, "content-type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 10,
          method: "tools/call",
          params: {
            name: "scopebrim_triage_risks",
            arguments: { briefText: "Clinic portal with patient prescriptions quoted in USD and AED" },
          },
        }),
      }),
      env,
      mockDeps
    );
    const triageData = JSON.parse(
      ((await triage.json()) as { result: { content: Array<{ text: string }> } }).result.content[0]!.text
    ) as { riskLevel: string; triggeredRules: string[] };
    expect(triageData.riskLevel).toBe("HIGH");
    expect(triageData.triggeredRules.some((r) => r.includes("R4"))).toBe(true);
    expect(triageData.triggeredRules.some((r) => r.includes("R6"))).toBe(true);

    const screen = await handleWorkerRequest(
      new Request("https://scopebrim.example/mcp", {
        method: "POST",
        headers: { authorization: `Bearer ${tokenJson.access_token}`, "content-type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 11,
          method: "tools/call",
          params: {
            name: "scopebrim_render_review_screen",
            arguments: {
              proposalId: "prop-xss",
              title: "<script>alert(1)</script> Store",
              currency: "USD",
              amountMinor: "120000",
              riskLevel: "LOW",
            },
          },
        }),
      }),
      env,
      mockDeps
    );
    const screenBody = (await screen.json()) as {
      result: { content: Array<{ type: string; text?: string; resource?: { text: string; uri: string } }> };
    };
    expect(screenBody.result.content[0]?.text).toContain("1200.00 USD");
    expect(screenBody.result.content[1]?.resource?.text).not.toContain("<script>");
    expect(screenBody.result.content[1]?.resource?.text).toContain("&lt;script&gt;");

    const resources = await handleWorkerRequest(
      new Request("https://scopebrim.example/mcp", {
        method: "POST",
        headers: { authorization: `Bearer ${tokenJson.access_token}`, "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 12, method: "resources/list" }),
      }),
      env,
      mockDeps
    );
    const resList = (await resources.json()) as { result: { resources: Array<{ uri: string }> } };
    expect(resList.result.resources.map((r) => r.uri)).toEqual([
      "ui://scopebrim/proposal-review.html",
      "scopebrim://skills/scope-risk-triage",
    ]);

    const readSkill = await handleWorkerRequest(
      new Request("https://scopebrim.example/mcp", {
        method: "POST",
        headers: { authorization: `Bearer ${tokenJson.access_token}`, "content-type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 13,
          method: "resources/read",
          params: { uri: "scopebrim://skills/scope-risk-triage" },
        }),
      }),
      env,
      mockDeps
    );
    const skillBody = (await readSkill.json()) as { result: { contents: Array<{ text: string }> } };
    expect(skillBody.result.contents[0]?.text).toContain("scope-risk-triage");
  });
});

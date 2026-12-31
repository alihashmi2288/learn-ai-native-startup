import { describe, expect, it } from "vitest";
import { hashPassword } from "../src/auth/password.js";
import { FakeProposalAdapter } from "../src/dsor/adapters/fake.js";
import worker, {
  ScopeBrimWorkerDO,
  buildAllowlistedSpan,
  handleWorkerRequest,
  signSessionToken,
  verifySessionToken,
  type LiveLoginMemberRecord,
  type WorkerRuntimeDeps,
} from "../src/index.js";

const TEST_SECRET = "test-only-better-auth-secret-32-chars-min";
const FAKE_DB_URL = "postgresql://user:pass@ep-test.example.neon.tech/neondb";

async function createMockRuntime() {
  const harborPass = "HarborOwner#2026!";
  const viewerPass = "HarborViewer#2026!";
  const crescentPass = "CrescentOwner#2026!";
  const harborHash = await hashPassword(harborPass);
  const viewerHash = await hashPassword(viewerPass);
  const crescentHash = await hashPassword(crescentPass);

  const membersByEmail = new Map<string, LiveLoginMemberRecord>([
    [
      "owner@harbor.example",
      {
        company_id: "org-harbor-studio",
        user_id: "usr-harbor-owner",
        role: "owner",
        active: true,
        password_hash: harborHash,
      },
    ],
    [
      "viewer@harbor.example",
      {
        company_id: "org-harbor-studio",
        user_id: "usr-harbor-viewer",
        role: "viewer",
        active: true,
        password_hash: viewerHash,
      },
    ],
    [
      "owner@crescent.example",
      {
        company_id: "org-crescent-digital",
        user_id: "usr-crescent-owner",
        role: "owner",
        active: true,
        password_hash: crescentHash,
      },
    ],
    [
      "revoked@harbor.example",
      {
        company_id: "org-harbor-studio",
        user_id: "user-revoked",
        role: "reviewer",
        active: false,
        password_hash: harborHash,
      },
    ],
  ]);

  const authCodes = new Map<string, { companyId: string; consumed: boolean }>();
  const sharedPort = new FakeProposalAdapter();

  await sharedPort.insertProposal(
    { companyId: "org-harbor-studio", userId: "usr-harbor-owner", role: "owner", verifiedToken: true },
    {
      proposalId: "prop-harbor-001",
      companyId: "org-harbor-studio",
      clientRef: "client-harbor-synth",
      title: "Harbor Studio — Next.js E-Commerce Storefront",
      summary: "Synthetic brief for Harbor Studio",
      proposalDate: "2026-12-31",
      total: { amountMinor: "240000", currency: "USD" },
      exclusions: ["Hosting & domain renewals"],
      ksorRulesCited: [{ id: "rule-02", version: "1.0.0", status: "draft" }],
      idempotencyKey: "seed-harbor-001",
      status: "awaiting_approval",
      version: 1,
      createdAt: "2026-12-31T00:00:00.000Z",
    }
  );
  await sharedPort.insertProposal(
    { companyId: "org-crescent-digital", userId: "usr-crescent-owner", role: "owner", verifiedToken: true },
    {
      proposalId: "prop-crescent-001",
      companyId: "org-crescent-digital",
      clientRef: "client-crescent-synth",
      title: "Crescent Digital — Private UAE Portal",
      summary: "Company B secret proposal",
      proposalDate: "2026-12-31",
      total: { amountMinor: "850000", currency: "AED" },
      exclusions: ["Hosting"],
      ksorRulesCited: [],
      idempotencyKey: "seed-crescent-001",
      status: "draft",
      version: 1,
      createdAt: "2026-12-31T00:00:00.000Z",
    }
  );

  const deps: WorkerRuntimeDeps = {
    checkDatabase: async () => ({ ok: true, latencyMs: 12 }),
    lookupMemberByEmail: async (_dbUrl, email) => membersByEmail.get(email.toLowerCase()) ?? null,
    checkLiveMembership: async (_dbUrl, companyId, userId) => {
      for (const m of membersByEmail.values()) {
        if (m.company_id === companyId && m.user_id === userId) {
          return { organizationId: m.company_id, userId: m.user_id, role: m.role, active: m.active };
        }
      }
      return null;
    },
    saveAuthCode: async (_dbUrl, companyId, _userId, codeHash) => {
      authCodes.set(codeHash, { companyId, consumed: false });
    },
    consumeAuthCode: async (_dbUrl, companyId, codeHash) => {
      const entry = authCodes.get(codeHash);
      if (!entry || entry.companyId !== companyId || entry.consumed) return false;
      entry.consumed = true;
      return true;
    },
    createProposalPort: () => sharedPort,
    listTenantPassages: async (_dbUrl, companyId) =>
      companyId === "org-harbor-studio"
        ? [
            {
              passage_id: "pass-harbor-1",
              source_id: "harbor-policy.md:L12-L18",
              content_masked: "Supplier code SUP-4471 hosting is billed pass-through directly to the client.",
            },
          ]
        : [
            {
              passage_id: "pass-crescent-1",
              source_id: "crescent-secret.md:L1-L5",
              content_masked: "Confidential Company B code ZETA-991.",
            },
          ],
  };

  return { deps, harborPass, viewerPass, crescentPass };
}

async function parseMcpResponse(res: Response): Promise<Record<string, unknown>> {
  const ct = res.headers.get("content-type") ?? "";
  const text = await res.text();
  if (ct.includes("text/event-stream")) {
    for (const line of text.split(/\r?\n/)) {
      if (line.startsWith("data:")) {
        const candidate = line.slice(5).trim();
        if (candidate) return JSON.parse(candidate) as Record<string, unknown>;
      }
    }
  }
  return JSON.parse(text) as Record<string, unknown>;
}

describe("Unified Worker Entrypoint (MCP SDK v2 + createMcpHandler + Per-User OAuth 2.1 + DSoR)", () => {
  it("strips PII in allowlisted spans, serves /healthz + OAuth metadata, and enforces 401/403 walls", async () => {
    const { deps } = await createMockRuntime();
    const span = buildAllowlistedSpan("sb-corr-1234", "mcp.tools.call", {
      company_id: "org-harbor-studio",
      tool_name: "list_proposals",
      rawBrief: "SECRET CLIENT EMAIL owner@secret.example",
    });
    expect(span.attributes).toEqual({
      company_id: "org-harbor-studio",
      tool_name: "list_proposals",
    });

    const health = await handleWorkerRequest(
      new Request("https://scopebrim.example/healthz"),
      { DATABASE_URL: FAKE_DB_URL, BETTER_AUTH_SECRET: TEST_SECRET, ENVIRONMENT: "production" },
      deps
    );
    expect(health.status).toBe(200);
    expect(health.headers.get("x-correlation-id")).toMatch(/^sb-/);
    const healthJson = (await health.json()) as {
      ok: boolean;
      databaseConnected: boolean;
      perUserPasswordAuth: boolean;
      singleUseOAuthCodes: boolean;
      mcpAppsEnabled: boolean;
    };
    expect(healthJson.ok).toBe(true);
    expect(healthJson.databaseConnected).toBe(true);
    expect(healthJson.perUserPasswordAuth).toBe(true);
    expect(healthJson.singleUseOAuthCodes).toBe(true);
    expect(healthJson.mcpAppsEnabled).toBe(true);

    // Unauthenticated & forged /mcp -> 401 with WWW-Authenticate resource_metadata
    const noAuth = await worker.fetch(new Request("https://scopebrim.example/mcp", { method: "POST" }), {
      BETTER_AUTH_SECRET: TEST_SECRET,
    });
    expect(noAuth.status).toBe(401);
    expect(noAuth.headers.get("www-authenticate")).toContain("oauth-protected-resource");

    const forged = await worker.fetch(
      new Request("https://scopebrim.example/mcp", {
        method: "POST",
        headers: { authorization: "Bearer v1.fake.sig" },
      }),
      { BETTER_AUTH_SECRET: TEST_SECRET }
    );
    expect(forged.status).toBe(401);

    // Expired token -> 401
    const expired = await signSessionToken(
      { sub: "usr-harbor-owner", orgId: "org-harbor-studio", role: "owner", scopes: ["proposal:read"], exp: Date.now() - 5000 },
      TEST_SECRET
    );
    const expRes = await worker.fetch(
      new Request("https://scopebrim.example/api/v1/proposals", { headers: { authorization: `Bearer ${expired}` } }),
      { BETTER_AUTH_SECRET: TEST_SECRET }
    );
    expect(expRes.status).toBe(401);

    // Cross-tenant query/header override -> 403
    const validTok = await signSessionToken(
      { sub: "usr-harbor-owner", orgId: "org-harbor-studio", role: "owner", scopes: ["proposal:read"], exp: Date.now() + 60_000 },
      TEST_SECRET
    );
    expect((await verifySessionToken(validTok, TEST_SECRET)).ok).toBe(true);
    const overrideRes = await handleWorkerRequest(
      new Request("https://scopebrim.example/api/v1/proposals?company_id=org-crescent-digital", {
        headers: { authorization: `Bearer ${validTok}` },
      }),
      { DATABASE_URL: FAKE_DB_URL, BETTER_AUTH_SECRET: TEST_SECRET },
      deps
    );
    expect(overrideRes.status).toBe(403);

    // Revoked member -> 403 immediately
    const revokedTok = await signSessionToken(
      { sub: "user-revoked", orgId: "org-harbor-studio", role: "reviewer", scopes: ["proposal:read"], exp: Date.now() + 60_000 },
      TEST_SECRET
    );
    const revRes = await handleWorkerRequest(
      new Request("https://scopebrim.example/api/v1/proposals", { headers: { authorization: `Bearer ${revokedTok}` } }),
      { DATABASE_URL: FAKE_DB_URL, BETTER_AUTH_SECRET: TEST_SECRET },
      deps
    );
    expect(revRes.status).toBe(403);
  });

  it("enforces per-user email/password OAuth 2.1 PKCE, blocks code replay, and derives tenant strictly from DB", async () => {
    const { deps, harborPass } = await createMockRuntime();
    const env = { DATABASE_URL: FAKE_DB_URL, BETTER_AUTH_SECRET: TEST_SECRET };
    const redirectUri = "https://claude.ai/api/mcp/auth_callback";

    const dcrRes = await handleWorkerRequest(
      new Request("https://scopebrim.example/oauth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ client_name: "Claude Web", redirect_uris: [redirectUri] }),
      }),
      env,
      deps
    );
    expect(dcrRes.status).toBe(201);
    const { client_id: clientId } = (await dcrRes.json()) as { client_id: string };

    const codeVerifier = "scopebrim-pkce-verifier-string-with-at-least-43-characters-9999";
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(codeVerifier)));
    let bin = "";
    for (let i = 0; i < digest.length; i += 1) bin += String.fromCharCode(digest[i]!);
    const codeChallenge = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");

    // GET /oauth/authorize must NOT contain editable org_id/user_id inputs
    const getAuth = await handleWorkerRequest(
      new Request(
        `https://scopebrim.example/oauth/authorize?response_type=code&client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&state=s1&code_challenge=${codeChallenge}&code_challenge_method=S256`
      ),
      env,
      deps
    );
    expect(getAuth.status).toBe(200);
    const formHtml = await getAuth.text();
    expect(formHtml).toContain('name="email"');
    expect(formHtml).toContain('name="password"');
    expect(formHtml).not.toContain('name="org_id"');
    expect(formHtml).not.toContain('name="user_id"');

    // Wrong password rejected (401)
    const wrongPass = await handleWorkerRequest(
      new Request("https://scopebrim.example/oauth/authorize", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          response_type: "code",
          client_id: clientId,
          redirect_uri: redirectUri,
          state: "s1",
          code_challenge: codeChallenge,
          code_challenge_method: "S256",
          email: "owner@harbor.example",
          password: "WrongPassword#123",
        }).toString(),
      }),
      env,
      deps
    );
    expect(wrongPass.status).toBe(401);

    // Valid login succeeds and ignores any attempted spoofed org_id form field!
    const okAuth = await handleWorkerRequest(
      new Request("https://scopebrim.example/oauth/authorize", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          response_type: "code",
          client_id: clientId,
          redirect_uri: redirectUri,
          state: "s1",
          code_challenge: codeChallenge,
          code_challenge_method: "S256",
          email: "owner@harbor.example",
          password: harborPass,
          org_id: "org-crescent-digital",
        }).toString(),
      }),
      env,
      deps
    );
    expect(okAuth.status).toBe(302);
    const code = new URL(okAuth.headers.get("location")!).searchParams.get("code")!;

    // First token exchange succeeds
    const tok1 = await handleWorkerRequest(
      new Request("https://scopebrim.example/oauth/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          code_verifier: codeVerifier,
          client_id: clientId,
          redirect_uri: redirectUri,
        }).toString(),
      }),
      env,
      deps
    );
    expect(tok1.status).toBe(200);
    const tokJson = (await tok1.json()) as { access_token: string };
    const decoded = await verifySessionToken(tokJson.access_token, TEST_SECRET);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.session.orgId).toBe("org-harbor-studio");
      expect(decoded.session.sub).toBe("usr-harbor-owner");
    }

    // Replaying the SAME authorization code MUST fail closed (400 CODE_ALREADY_USED)
    const replay = await handleWorkerRequest(
      new Request("https://scopebrim.example/oauth/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          code_verifier: codeVerifier,
          client_id: clientId,
          redirect_uri: redirectUri,
        }).toString(),
      }),
      env,
      deps
    );
    expect(replay.status).toBe(400);
    const replayBody = (await replay.json()) as { error_description: string };
    expect(replayBody.error_description).toBe("CODE_ALREADY_USED");
  });

  it("serves unified createMcpHandler tools, interactive MCP Apps resources, search cite/abstain, and tenant isolation", async () => {
    const { deps } = await createMockRuntime();
    const env = { DATABASE_URL: FAKE_DB_URL, BETTER_AUTH_SECRET: TEST_SECRET };
    const harborToken = await signSessionToken(
      {
        sub: "usr-harbor-owner",
        orgId: "org-harbor-studio",
        role: "owner",
        scopes: ["proposal:read", "proposal:draft", "proposal:approve"],
        exp: Date.now() + 60_000,
      },
      TEST_SECRET
    );
    const viewerToken = await signSessionToken(
      {
        sub: "usr-harbor-viewer",
        orgId: "org-harbor-studio",
        role: "viewer",
        scopes: ["proposal:read"],
        exp: Date.now() + 60_000,
      },
      TEST_SECRET
    );

    const mcpCall = async (token: string, body: unknown) => {
      const res = await handleWorkerRequest(
        new Request("https://scopebrim.example/mcp", {
          method: "POST",
          headers: {
            authorization: `Bearer ${token}`,
            "content-type": "application/json",
            accept: "application/json, text/event-stream",
            "mcp-protocol-version": "2025-03-26",
          },
          body: JSON.stringify(body),
        }),
        env,
        deps
      );
      expect(res.status).toBe(200);
      return parseMcpResponse(res);
    };

    // 1. tools/list returns unified TOOL_REGISTRY + MCP Apps tools
    const listTools = (await mcpCall(harborToken, {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
      params: {},
    })) as { result: { tools: Array<{ name: string }> } };
    const names = listTools.result.tools.map((t) => t.name);
    expect(names).toContain("list_proposals");
    expect(names).toContain("calculate_scope_quote");
    expect(names).toContain("show_review_screen");
    expect(names).toContain("show_dashboard");
    expect(names).toContain("search_documents");

    // 2. list_proposals isolates Harbor Studio from Crescent Digital
    const listProps = (await mcpCall(harborToken, {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "list_proposals", arguments: {} },
    })) as { result: { content: Array<{ text: string }> } };
    const parsedProps = JSON.parse(listProps.result.content[0]!.text) as {
      proposals: Array<{ proposalId: string }>;
    };
    expect(parsedProps.proposals.map((p) => p.proposalId)).toEqual(["prop-harbor-001"]);

    // 3. show_review_screen returns structuredContent + plain-text fallback AND ui:// resource uses MCP Apps MIME
    const revCall = (await mcpCall(harborToken, {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "show_review_screen", arguments: { proposalId: "prop-harbor-001" } },
    })) as {
      result: {
        content: Array<{ text: string }>;
        structuredContent: { reviewPayload: { proposalId: string; canApprove: boolean } };
      };
    };
    expect(revCall.result.content[0]!.text).toContain("2400.00 USD");
    expect(revCall.result.structuredContent.reviewPayload.proposalId).toBe("prop-harbor-001");
    expect(revCall.result.structuredContent.reviewPayload.canApprove).toBe(true);

    const readUi = (await mcpCall(harborToken, {
      jsonrpc: "2.0",
      id: 4,
      method: "resources/read",
      params: { uri: "ui://scopebrim/proposal-review.html" },
    })) as { result: { contents: Array<{ mimeType: string; text: string }> } };
    expect(readUi.result.contents[0]!.mimeType).toBe("text/html;profile=mcp-app");
    expect(readUi.result.contents[0]!.text).toContain("ui/initialize");

    // 4. Hidden submit_proposal_review refuses viewer (403) and succeeds for owner
    const viewerSubmit = (await mcpCall(viewerToken, {
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: {
        name: "submit_proposal_review",
        arguments: {
          proposalId: "prop-harbor-001",
          decision: "approved",
          reason: "Viewer attempting approve",
          idempotencyKey: "k-view-try",
        },
      },
    })) as { result: { isError?: boolean; content: Array<{ text: string }> } };
    expect(viewerSubmit.result.isError).toBe(true);
    expect(viewerSubmit.result.content[0]!.text).toContain("403");

    // 5. show_dashboard returns approved parts + complete text fallback
    const dashCall = (await mcpCall(harborToken, {
      jsonrpc: "2.0",
      id: 6,
      method: "tools/call",
      params: {
        name: "show_dashboard",
        arguments: {
          blocks: [
            { part: "status_board", query: "proposal_status_summary" },
            { part: "metric_card", query: "accepted_revenue_metric" },
          ],
        },
      },
    })) as { result: { content: Array<{ text: string }>; structuredContent: { dashboard: { companyId: string } } } };
    expect(dashCall.result.content[0]!.text).toContain("org-harbor-studio");
    expect(dashCall.result.structuredContent.dashboard.companyId).toBe("org-harbor-studio");

    // 6. search_documents cites SUP-4471 for Harbor and abstains on Company B's ZETA-991
    const hitSearch = (await mcpCall(harborToken, {
      jsonrpc: "2.0",
      id: 7,
      method: "tools/call",
      params: { name: "search_documents", arguments: { query: "SUP-4471 hosting" } },
    })) as { result: { content: Array<{ text: string }> } };
    const hitJson = JSON.parse(hitSearch.result.content[0]!.text) as { status: string; citations: Array<{ source: string }> };
    expect(hitJson.status).toBe("CITED");
    expect(hitJson.citations[0]!.source).toBe("harbor-policy.md:L12-L18");

    const crossSearch = (await mcpCall(harborToken, {
      jsonrpc: "2.0",
      id: 8,
      method: "tools/call",
      params: { name: "search_documents", arguments: { query: "ZETA-991" } },
    })) as { result: { content: Array<{ text: string }> } };
    expect(JSON.parse(crossSearch.result.content[0]!.text).status).toBe("ABSTAIN");

    // 7. Face 1 /api/v1/proposals uses the EXACT SAME DsorDoor & tenant context
    const apiRes = await handleWorkerRequest(
      new Request("https://scopebrim.example/api/v1/proposals", {
        headers: { authorization: `Bearer ${harborToken}` },
      }),
      env,
      deps
    );
    expect(apiRes.status).toBe(200);
    const apiJson = (await apiRes.json()) as { decisionId: string; proposals: Array<{ proposalId: string }> };
    expect(apiJson.decisionId).toMatch(/^dec-/);
    expect(apiJson.proposals.map((p) => p.proposalId)).toEqual(["prop-harbor-001"]);

    // 8. ScopeBrimWorkerDO enforces verified org:user isolation
    const doObj = new ScopeBrimWorkerDO();
    expect((await doObj.fetch(new Request("https://do/draft?proposalId=p1"))).status).toBe(401);
    const saveDraft = await doObj.fetch(
      new Request("https://do/draft", {
        method: "POST",
        headers: { "x-verified-org-id": "org-harbor-studio", "x-verified-user-id": "usr-harbor-owner" },
        body: JSON.stringify({ proposalId: "prop-harbor-001", itemId: "scope-summary", choice: "accept" }),
      })
    );
    expect(saveDraft.status).toBe(200);
    const otherOrgDraft = await doObj.fetch(
      new Request("https://do/draft?proposalId=prop-harbor-001", {
        headers: { "x-verified-org-id": "org-crescent-digital", "x-verified-user-id": "usr-crescent-owner" },
      })
    );
    const otherJson = (await otherOrgDraft.json()) as { decisions: Record<string, string> };
    expect(otherJson.decisions).toEqual({});
  });
});

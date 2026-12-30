import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

/**
 * ScopeBrim Single Cloudflare Worker Entrypoint (`venture/product/src/index.ts`)
 * Referenced by `venture/product/cloudflare.config.ts` (`main: "src/index.ts"`).
 *
 * Uses pure Web Standards (zero `nodejs_compat`) + Zod 4 + `@modelcontextprotocol/sdk`
 * + Web Crypto HMAC-SHA256 Bearer session verification + Neon Serverless HTTP SQL
 * under `SET LOCAL ROLE scopebrim_app` (`NOBYPASSRLS`) + allowlisted correlation tracing.
 *
 * Exposes:
 *   - GET  /healthz                               -> 200 OK + live Neon `SELECT 1` status
 *   - GET  /.well-known/oauth-protected-resource  -> 200 OK RFC 9728 OAuth metadata
 *   - POST /mcp                                   -> JSON-RPC 2.0 (`initialize`, `tools/list`,
 *                                                    `tools/call`: `scopebrim_validate_brief_quote`,
 *                                                    `scopebrim_list_proposals`) behind Bearer auth
 *   - GET  /api/v1/proposals                      -> Live Neon forced-RLS query as `scopebrim_app`
 *   - ScopeBrimWorkerDO                           -> Durable Object export (offline-tested; live DO pending)
 */

export interface ScopeBrimEnv {
  readonly BETTER_AUTH_SECRET?: string;
  readonly DATABASE_URL?: string;
  readonly GEMINI_API_KEY?: string;
  readonly ENVIRONMENT?: string;
}

export interface TenantProposalRow {
  readonly proposal_id: string;
  readonly client_ref: string;
  readonly title: string;
  readonly currency: string;
  readonly amount_minor: string;
  readonly status: string;
}

export interface LiveMembershipRecord {
  readonly role: "owner" | "reviewer" | "viewer";
  readonly active: boolean;
}

export interface WorkerRuntimeDeps {
  readonly checkDatabase?: (dbUrl: string) => Promise<{ readonly ok: boolean; readonly latencyMs: number }>;
  readonly checkLiveMembership?: (
    dbUrl: string,
    companyId: string,
    userId: string
  ) => Promise<LiveMembershipRecord | null>;
  readonly listTenantProposals?: (dbUrl: string, companyId: string) => Promise<readonly TenantProposalRow[]>;
}

export const ProposalBriefInputSchema = z.object({
  clientRef: z.string().min(1).max(120),
  title: z.string().min(3).max(200),
  currency: z.enum(["USD", "AED", "PKR"]),
  amountMinor: z.string().regex(/^\d+$/, "Integer minor units required"),
});

export const SessionTokenPayloadSchema = z.object({
  sub: z.string().min(1).max(120),
  orgId: z.string().min(1).max(120),
  role: z.enum(["owner", "reviewer", "viewer"]),
  scopes: z.array(z.enum(["proposal:read", "proposal:draft", "proposal:approve"])).min(1),
  exp: z.number().int().positive(),
});

export type SessionTokenPayload = z.infer<typeof SessionTokenPayloadSchema>;

const ALLOWED_TRACE_KEYS = new Set([
  "company_id",
  "tool_name",
  "status",
  "duration_ms",
  "http_status",
  "environment",
]);

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) return null;
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (input.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i]! ^ b[i]!;
  }
  return diff === 0;
}

async function computeHmacSha256(secret: string, message: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, textEncoder.encode(message));
  return new Uint8Array(sig);
}

/** Issues an HMAC-SHA256 signed Bearer session token bound to one organization and expiry. */
export async function signSessionToken(payload: SessionTokenPayload, secret: string): Promise<string> {
  const validated = SessionTokenPayloadSchema.parse(payload);
  const payloadB64 = toBase64Url(textEncoder.encode(JSON.stringify(validated)));
  const signingInput = `v1.${payloadB64}`;
  const sigBytes = await computeHmacSha256(secret, signingInput);
  return `${signingInput}.${toBase64Url(sigBytes)}`;
}

/** Cryptographically verifies a Bearer session token using Web Crypto HMAC-SHA256 (fail closed). */
export async function verifySessionToken(
  token: string,
  secret: string | undefined,
  nowMs: number = Date.now()
): Promise<{ readonly ok: true; readonly session: SessionTokenPayload } | { readonly ok: false; readonly reason: string }> {
  if (!secret || secret.trim().length < 16) {
    return { ok: false, reason: "AUTH_SECRET_NOT_CONFIGURED" };
  }
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") {
    return { ok: false, reason: "MALFORMED_TOKEN" };
  }
  const [, payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) {
    return { ok: false, reason: "MALFORMED_TOKEN" };
  }
  const providedSig = fromBase64Url(sigB64);
  if (!providedSig) {
    return { ok: false, reason: "INVALID_SIGNATURE" };
  }
  const expectedSig = await computeHmacSha256(secret, `v1.${payloadB64}`);
  if (!constantTimeEqual(providedSig, expectedSig)) {
    return { ok: false, reason: "INVALID_SIGNATURE" };
  }
  const payloadBytes = fromBase64Url(payloadB64);
  if (!payloadBytes) {
    return { ok: false, reason: "INVALID_CLAIMS" };
  }
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(textDecoder.decode(payloadBytes));
  } catch {
    return { ok: false, reason: "INVALID_CLAIMS" };
  }
  const parsed = SessionTokenPayloadSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return { ok: false, reason: "INVALID_CLAIMS" };
  }
  if (nowMs >= parsed.data.exp) {
    return { ok: false, reason: "TOKEN_EXPIRED" };
  }
  return { ok: true, session: parsed.data };
}

/** Runs a lightweight live `SELECT 1` probe against Neon Serverless HTTP SQL. */
export async function queryNeonHealth(dbUrl: string): Promise<{ readonly ok: boolean; readonly latencyMs: number }> {
  const start = Date.now();
  try {
    const host = new URL(dbUrl).hostname;
    const res = await fetch(`https://${host}/sql`, {
      method: "POST",
      headers: {
        "Neon-Connection-String": dbUrl,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query: "SELECT 1 AS ok" }),
    });
    return { ok: res.ok, latencyMs: Math.max(0, Date.now() - start) };
  } catch {
    return { ok: false, latencyMs: Math.max(0, Date.now() - start) };
  }
}

/** Verifies live org_members row under `SET LOCAL ROLE scopebrim_app` so removed members fail closed immediately. */
export async function queryNeonLiveMembership(
  dbUrl: string,
  companyId: string,
  userId: string
): Promise<LiveMembershipRecord | null> {
  const host = new URL(dbUrl).hostname;
  const res = await fetch(`https://${host}/sql`, {
    method: "POST",
    headers: {
      "Neon-Connection-String": dbUrl,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      queries: [
        { query: "SET LOCAL ROLE scopebrim_app" },
        { query: "SELECT set_config('app.company_id', $1, true)", params: [companyId] },
        { query: "SELECT role, active FROM org_members WHERE user_id = $1 LIMIT 1", params: [userId] },
      ],
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { results?: Array<{ rows?: Array<{ role?: string; active?: boolean }> }> };
  const row = data.results?.[2]?.rows?.[0];
  if (!row || (row.role !== "owner" && row.role !== "reviewer" && row.role !== "viewer")) return null;
  return { role: row.role, active: Boolean(row.active) };
}

/** Reads tenant proposals inside an atomic Neon HTTP transaction under `scopebrim_app` (`NOBYPASSRLS`). */
export async function queryNeonTenantProposals(
  dbUrl: string,
  companyId: string
): Promise<readonly TenantProposalRow[]> {
  const host = new URL(dbUrl).hostname;
  const res = await fetch(`https://${host}/sql`, {
    method: "POST",
    headers: {
      "Neon-Connection-String": dbUrl,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      queries: [
        { query: "SET LOCAL ROLE scopebrim_app" },
        { query: "SELECT set_config('app.company_id', $1, true)", params: [companyId] },
        {
          query:
            "SELECT proposal_id, client_ref, title, currency, amount_minor::text AS amount_minor, status FROM proposals ORDER BY created_at DESC LIMIT 20",
        },
      ],
    }),
  });
  if (!res.ok) {
    throw new Error(`NEON_HTTP_ERROR_${res.status}`);
  }
  const data = (await res.json()) as { results?: Array<{ rows?: TenantProposalRow[] }> };
  return data.results?.[2]?.rows ?? [];
}

/** Emits a zero-PII structured span log containing strictly allowlisted keys only. */
export function buildAllowlistedSpan(
  correlationId: string,
  name: string,
  rawAttributes: Record<string, string | number>
): Readonly<{ correlationId: string; component: "worker"; name: string; attributes: Record<string, string | number> }> {
  const attributes: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(rawAttributes)) {
    if (ALLOWED_TRACE_KEYS.has(k)) {
      attributes[k] = v;
    }
  }
  return Object.freeze({ correlationId, component: "worker", name, attributes });
}

const MCP_TOOL_DEFINITIONS = [
  {
    name: "scopebrim_validate_brief_quote",
    title: "Validate Single-Currency ScopeBrim Brief Quote",
    description:
      "Validates single-currency integer minor-unit quote inputs using ScopeBrim's Zod 4 contract before DSoR proposal creation.",
    inputSchema: {
      type: "object",
      required: ["clientRef", "title", "currency", "amountMinor"],
      properties: {
        clientRef: { type: "string", minLength: 1, maxLength: 120 },
        title: { type: "string", minLength: 3, maxLength: 200 },
        currency: { type: "string", enum: ["USD", "AED", "PKR"] },
        amountMinor: { type: "string", pattern: "^\\d+$" },
      },
    },
  },
  {
    name: "scopebrim_list_proposals",
    title: "List Signed-In Company Proposals",
    description:
      "Lists proposals for the signed-in organization from Neon PostgreSQL under SET LOCAL ROLE scopebrim_app forced RLS.",
    inputSchema: { type: "object", properties: {} },
  },
] as const;

/** Builds ScopeBrim's MCP Server instance backed by real MCP SDK + Zod 4 schemas. */
export function createScopeBrimMcpServer(): McpServer {
  const server = new McpServer({
    name: "scopebrim",
    version: "0.1.0",
  });
  server.registerTool(
    "scopebrim_validate_brief_quote",
    {
      title: "Validate Single-Currency ScopeBrim Brief Quote",
      description:
        "Validates single-currency integer minor-unit quote inputs using ScopeBrim's Zod 4 contract before DSoR proposal creation.",
      inputSchema: ProposalBriefInputSchema,
    },
    async (args) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify({
            ok: true,
            clientRef: args.clientRef,
            currency: args.currency,
            amountMinor: args.amountMinor,
          }),
        },
      ],
    })
  );
  return server;
}

export class ScopeBrimWorkerDO {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/healthz") {
      return Response.json({ ok: true, object: "ScopeBrimWorkerDO" }, { status: 200 });
    }
    return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
}

function resolveCorrelationId(request: Request): string {
  const incoming = request.headers.get("x-correlation-id")?.trim();
  if (incoming && /^[A-Za-z0-9_-]{8,64}$/.test(incoming)) {
    return incoming;
  }
  return `sb-${crypto.randomUUID()}`;
}

function jsonResponse(
  body: unknown,
  status: number,
  correlationId: string,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-correlation-id": correlationId,
      ...extraHeaders,
    },
  });
}

export async function handleWorkerRequest(
  request: Request,
  env: ScopeBrimEnv = {},
  deps: WorkerRuntimeDeps = {}
): Promise<Response> {
  const startMs = Date.now();
  const correlationId = resolveCorrelationId(request);
  const url = new URL(request.url);
  const path = url.pathname;
  const environment = env.ENVIRONMENT ?? "staging";
  const checkDb = deps.checkDatabase ?? queryNeonHealth;
  const checkMembership = deps.checkLiveMembership ?? queryNeonLiveMembership;
  const listProposals = deps.listTenantProposals ?? queryNeonTenantProposals;

  if (request.method === "GET" && path === "/healthz") {
    const dbCheck = env.DATABASE_URL
      ? await checkDb(env.DATABASE_URL)
      : { ok: false, latencyMs: 0 };
    buildAllowlistedSpan(correlationId, "healthz", {
      environment,
      http_status: 200,
      duration_ms: Date.now() - startMs,
      status: dbCheck.ok ? "OK" : "DEGRADED",
    });
    return jsonResponse(
      {
        ok: true,
        service: "scopebrim",
        version: "0.1.0",
        environment,
        databaseConfigured: Boolean(env.DATABASE_URL),
        databaseConnected: dbCheck.ok,
        databaseLatencyMs: dbCheck.latencyMs,
        authConfigured: Boolean(env.BETTER_AUTH_SECRET),
        mcpProtocol: "jsonrpc-2.0",
        correlationId,
      },
      200,
      correlationId
    );
  }

  if (request.method === "GET" && path === "/.well-known/oauth-protected-resource") {
    const origin = url.origin;
    return jsonResponse(
      {
        resource: `${origin}/mcp`,
        authorization_servers: [origin],
        bearer_methods_supported: ["header"],
        scopes_supported: ["proposal:read", "proposal:draft", "proposal:approve"],
      },
      200,
      correlationId
    );
  }

  // Verify signed Bearer session token on all protected product doors (fail closed)
  if (path === "/mcp" || path.startsWith("/mcp/") || path.startsWith("/api/v1/")) {
    const wwwAuth = {
      "www-authenticate": `Bearer resource_metadata="${url.origin}/.well-known/oauth-protected-resource"`,
    };
    const authHeader = request.headers.get("authorization") ?? "";
    const match = /^Bearer\s+(\S+)$/i.exec(authHeader.trim());
    if (!match?.[1]) {
      return jsonResponse(
        {
          error: "UNAUTHORIZED",
          reason: "MISSING_BEARER_TOKEN",
          message: "Supply a cryptographically signed Bearer session token.",
        },
        401,
        correlationId,
        wwwAuth
      );
    }

    const verified = await verifySessionToken(match[1], env.BETTER_AUTH_SECRET);
    if (!verified.ok) {
      return jsonResponse(
        {
          error: "UNAUTHORIZED",
          reason: verified.reason,
          message: "Bearer token failed cryptographic verification or expired.",
        },
        401,
        correlationId,
        wwwAuth
      );
    }

    // Refuse untrusted company_id overrides from query string or headers
    const claimedOrg = url.searchParams.get("company_id") ?? request.headers.get("x-company-id");
    if (claimedOrg && claimedOrg !== verified.session.orgId) {
      return jsonResponse(
        {
          error: "FORBIDDEN",
          reason: "CROSS_TENANT_OVERRIDE_REFUSED",
          message: "Tenant context is derived strictly from the signed session token.",
        },
        403,
        correlationId
      );
    }

    // Re-check live DB membership on every request (immediate revocation — fail closed)
    if (!env.DATABASE_URL) {
      return jsonResponse(
        { error: "SERVICE_UNAVAILABLE", reason: "DATABASE_NOT_CONFIGURED" },
        503,
        correlationId
      );
    }
    const liveMember = await checkMembership(env.DATABASE_URL, verified.session.orgId, verified.session.sub);
    if (!liveMember || !liveMember.active) {
      return jsonResponse(
        {
          error: "FORBIDDEN",
          reason: "MEMBERSHIP_REVOKED_OR_MISSING",
          message: "Active organization membership could not be confirmed in Neon.",
        },
        403,
        correlationId
      );
    }
    const effectiveRole = liveMember.role;

    if (path === "/mcp" || path.startsWith("/mcp/")) {
      if (request.method !== "POST") {
        return jsonResponse(
          { error: "METHOD_NOT_ALLOWED", message: "Send JSON-RPC 2.0 requests via POST /mcp." },
          405,
          correlationId
        );
      }

      let rpc: { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };
      try {
        rpc = (await request.json()) as typeof rpc;
      } catch {
        return jsonResponse(
          { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } },
          400,
          correlationId
        );
      }

      const rpcId = rpc.id ?? null;
      if (rpc.method === "initialize") {
        buildAllowlistedSpan(correlationId, "mcp.initialize", {
          company_id: verified.session.orgId,
          http_status: 200,
          duration_ms: Date.now() - startMs,
          status: "OK",
        });
        return jsonResponse(
          {
            jsonrpc: "2.0",
            id: rpcId,
            result: {
              protocolVersion: "2025-03-26",
              serverInfo: { name: "scopebrim", version: "0.1.0" },
              capabilities: { tools: {} },
            },
          },
          200,
          correlationId
        );
      }

      if (rpc.method === "tools/list") {
        return jsonResponse(
          { jsonrpc: "2.0", id: rpcId, result: { tools: MCP_TOOL_DEFINITIONS } },
          200,
          correlationId
        );
      }

      if (rpc.method === "tools/call") {
        const toolName = String(rpc.params?.name ?? "");
        const args = (rpc.params?.arguments ?? {}) as Record<string, unknown>;

        if (toolName === "scopebrim_validate_brief_quote") {
          const parsed = ProposalBriefInputSchema.safeParse(args);
          if (!parsed.success) {
            return jsonResponse(
              {
                jsonrpc: "2.0",
                id: rpcId,
                error: {
                  code: -32602,
                  message: "Invalid brief quote parameters",
                  data: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
                },
              },
              200,
              correlationId
            );
          }
          buildAllowlistedSpan(correlationId, "mcp.tools.call", {
            company_id: verified.session.orgId,
            tool_name: toolName,
            http_status: 200,
            duration_ms: Date.now() - startMs,
            status: "OK",
          });
          return jsonResponse(
            {
              jsonrpc: "2.0",
              id: rpcId,
              result: {
                content: [
                  {
                    type: "text",
                    text: JSON.stringify({
                      ok: true,
                      companyId: verified.session.orgId,
                      clientRef: parsed.data.clientRef,
                      title: parsed.data.title,
                      currency: parsed.data.currency,
                      amountMinor: parsed.data.amountMinor,
                    }),
                  },
                ],
              },
            },
            200,
            correlationId
          );
        }

        if (toolName === "scopebrim_list_proposals") {
          if (!verified.session.scopes.includes("proposal:read")) {
            return jsonResponse(
              { jsonrpc: "2.0", id: rpcId, error: { code: -32003, message: "Missing proposal:read scope" } },
              403,
              correlationId
            );
          }
          if (!env.DATABASE_URL) {
            return jsonResponse(
              { jsonrpc: "2.0", id: rpcId, error: { code: -32000, message: "DATABASE_URL not configured" } },
              503,
              correlationId
            );
          }
          const rows = await listProposals(env.DATABASE_URL, verified.session.orgId);
          return jsonResponse(
            {
              jsonrpc: "2.0",
              id: rpcId,
              result: {
                content: [
                  {
                    type: "text",
                    text: JSON.stringify({
                      ok: true,
                      companyId: verified.session.orgId,
                      role: effectiveRole,
                      proposals: rows,
                    }),
                  },
                ],
              },
            },
            200,
            correlationId
          );
        }

        return jsonResponse(
          { jsonrpc: "2.0", id: rpcId, error: { code: -32601, message: `Unknown tool: ${toolName}` } },
          200,
          correlationId
        );
      }

      return jsonResponse(
        { jsonrpc: "2.0", id: rpcId, error: { code: -32601, message: `Method not found: ${String(rpc.method)}` } },
        200,
        correlationId
      );
    }

    if (!verified.session.scopes.includes("proposal:read")) {
      return jsonResponse(
        {
          error: "FORBIDDEN",
          reason: "INSUFFICIENT_SCOPE",
          message: "Required scope proposal:read is missing.",
        },
        403,
        correlationId
      );
    }

    if (!env.DATABASE_URL) {
      return jsonResponse(
        { error: "SERVICE_UNAVAILABLE", reason: "DATABASE_NOT_CONFIGURED" },
        503,
        correlationId
      );
    }

    const proposals = await listProposals(env.DATABASE_URL, verified.session.orgId);
    buildAllowlistedSpan(correlationId, "api.v1.proposals", {
      company_id: verified.session.orgId,
      http_status: 200,
      duration_ms: Date.now() - startMs,
      status: "OK",
    });
    return jsonResponse(
      {
        ok: true,
        companyId: verified.session.orgId,
        actorId: verified.session.sub,
        role: effectiveRole,
        tenantEnforcedBy: "SET LOCAL ROLE scopebrim_app + FORCE ROW LEVEL SECURITY",
        proposals,
      },
      200,
      correlationId
    );
  }

  return jsonResponse({ error: "NOT_FOUND" }, 404, correlationId);
}

export default {
  fetch(request: Request, env: ScopeBrimEnv): Promise<Response> {
    return handleWorkerRequest(request, env);
  },
};

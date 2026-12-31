import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

/**
 * ScopeBrim Single Cloudflare Worker Entrypoint (`venture/product/src/index.ts`)
 * Referenced by `venture/product/cloudflare.config.ts` (`main: "src/index.ts"`).
 *
 * Uses pure Web Standards (zero `nodejs_compat`) + Zod 4 + `@modelcontextprotocol/sdk`
 * + OAuth 2.1 PKCE (S256) + RFC 7591 Dynamic Client Registration + RFC 8414/9728 discovery
 * + Web Crypto HMAC-SHA256 Bearer session verification + Neon Serverless HTTP SQL
 * under `SET LOCAL ROLE scopebrim_app` (`NOBYPASSRLS`) + allowlisted correlation tracing.
 *
 * Exposes:
 *   - GET  /healthz                                -> 200 OK + live Neon `SELECT 1` status
 *   - GET  /.well-known/oauth-protected-resource   -> 200 OK RFC 9728 metadata (also `/mcp` path)
 *   - GET  /.well-known/oauth-authorization-server -> 200 OK RFC 8414 OAuth 2.1 metadata
 *   - POST /oauth/register                         -> 201 Created RFC 7591 Dynamic Client Registration
 *   - GET/POST /oauth/authorize                    -> Interactive OAuth 2.1 PKCE sign-in & consent
 *   - POST /oauth/token                            -> OAuth 2.1 PKCE S256 token exchange
 *   - POST /mcp                                    -> JSON-RPC 2.0 (`initialize`, `tools/list`,
 *                                                     `tools/call`, `resources/list`, `resources/read`)
 *   - GET  /api/v1/proposals                       -> Live Neon forced-RLS query as `scopebrim_app`
 *   - ScopeBrimWorkerDO                            -> Durable Object export (offline-tested; live DO pending)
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

export const RiskTriageInputSchema = z.object({
  briefText: z.string().min(10).max(4000),
  targetCurrency: z.enum(["USD", "AED", "PKR"]).optional(),
});

export const ReviewScreenInputSchema = z.object({
  proposalId: z.string().min(1).max(120),
  title: z.string().min(3).max(200),
  currency: z.enum(["USD", "AED", "PKR"]),
  amountMinor: z.string().regex(/^\d+$/, "Integer minor units required"),
  riskLevel: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
});

export const SessionTokenPayloadSchema = z.object({
  sub: z.string().min(1).max(120),
  orgId: z.string().min(1).max(120),
  role: z.enum(["owner", "reviewer", "viewer"]),
  scopes: z.array(z.enum(["proposal:read", "proposal:draft", "proposal:approve"])).min(1),
  exp: z.number().int().positive(),
});

export type SessionTokenPayload = z.infer<typeof SessionTokenPayloadSchema>;

const DynamicClientPayloadSchema = z.object({
  name: z.string().min(1).max(120),
  redirectUris: z.array(z.string().url()).min(1).max(10),
  iat: z.number().int().positive(),
});

const AuthCodePayloadSchema = z.object({
  sub: z.string().min(1).max(120),
  orgId: z.string().min(1).max(120),
  role: z.enum(["owner", "reviewer", "viewer"]),
  scopes: z.array(z.enum(["proposal:read", "proposal:draft", "proposal:approve"])).min(1),
  clientId: z.string().min(1).max(1024),
  redirectUri: z.string().url(),
  codeChallenge: z.string().min(43).max(128),
  exp: z.number().int().positive(),
});

const ALLOWED_TRACE_KEYS = new Set([
  "company_id",
  "tool_name",
  "status",
  "duration_ms",
  "http_status",
  "environment",
]);

const VALID_SCOPES = new Set(["proposal:read", "proposal:draft", "proposal:approve"] as const);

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

function toHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i]!.toString(16).padStart(2, "0");
  }
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i]! ^ b[i]!;
  }
  return diff === 0;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isAllowedRedirectUri(uri: string): boolean {
  try {
    const parsed = new URL(uri);
    if (parsed.protocol === "https:") return true;
    if (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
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

async function sha256Base64Url(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", textEncoder.encode(input));
  return toBase64Url(new Uint8Array(digest));
}

async function signCompactBlob(prefix: string, payload: unknown, secret: string): Promise<string> {
  const payloadB64 = toBase64Url(textEncoder.encode(JSON.stringify(payload)));
  const signingInput = `${prefix}.${payloadB64}`;
  const sigBytes = await computeHmacSha256(secret, signingInput);
  return `${signingInput}.${toBase64Url(sigBytes)}`;
}

async function verifyCompactBlob(
  token: string,
  expectedPrefix: string,
  secret: string | undefined
): Promise<{ readonly ok: true; readonly data: unknown } | { readonly ok: false; readonly reason: string }> {
  if (!secret || secret.trim().length < 16) {
    return { ok: false, reason: "AUTH_SECRET_NOT_CONFIGURED" };
  }
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== expectedPrefix) {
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
  const expectedSig = await computeHmacSha256(secret, `${expectedPrefix}.${payloadB64}`);
  if (!constantTimeEqual(providedSig, expectedSig)) {
    return { ok: false, reason: "INVALID_SIGNATURE" };
  }
  const payloadBytes = fromBase64Url(payloadB64);
  if (!payloadBytes) {
    return { ok: false, reason: "INVALID_CLAIMS" };
  }
  try {
    return { ok: true, data: JSON.parse(textDecoder.decode(payloadBytes)) };
  } catch {
    return { ok: false, reason: "INVALID_CLAIMS" };
  }
}

/** Derives the server-checked OAuth authorize passcode from BETTER_AUTH_SECRET (never hard-coded). */
export async function deriveAuthorizePasscode(secret: string): Promise<string> {
  const mac = await computeHmacSha256(secret, "scopebrim:oauth:authorize:passcode:v1");
  return `sb-auth-${toHex(mac).slice(0, 24)}`;
}

/** Issues an HMAC-SHA256 signed Bearer session token bound to one organization and expiry. */
export async function signSessionToken(payload: SessionTokenPayload, secret: string): Promise<string> {
  const validated = SessionTokenPayloadSchema.parse(payload);
  return signCompactBlob("v1", validated, secret);
}

/** Cryptographically verifies a Bearer session token using Web Crypto HMAC-SHA256 (fail closed). */
export async function verifySessionToken(
  token: string,
  secret: string | undefined,
  nowMs: number = Date.now()
): Promise<{ readonly ok: true; readonly session: SessionTokenPayload } | { readonly ok: false; readonly reason: string }> {
  const blob = await verifyCompactBlob(token, "v1", secret);
  if (!blob.ok) return blob;
  const parsed = SessionTokenPayloadSchema.safeParse(blob.data);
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

/** Deterministic zero-key ScopeBrim R1–R6 risk triage + pass-through exclusions check. */
export function evaluateScopeRisks(briefText: string, targetCurrency?: "USD" | "AED" | "PKR") {
  const text = briefText.toLowerCase();
  const detectedCurrencies = [
    /\busd\b|\$/.test(text) ? "USD" : null,
    /\baed\b/.test(text) ? "AED" : null,
    /\bpkr\b/.test(text) ? "PKR" : null,
  ].filter((c): c is "USD" | "AED" | "PKR" => c !== null);

  const triggeredRules: string[] = [];
  let riskLevel: "LOW" | "MEDIUM" | "HIGH" = "LOW";
  let pricingModel = "Fixed Milestone (single currency + explicit exclusions)";

  if (detectedCurrencies.length > 1) {
    riskLevel = "MEDIUM";
    pricingModel = "Stop / Clarify Single Billing Currency First";
    triggeredRules.push(
      `R4 (Currency mismatch): Brief mixes ${detectedCurrencies.join(" + ")}; ScopeBrim refuses silent FX math.`
    );
  }
  if (/patient|prescription|medical|hipaa|clinic|kyc|passport|cnic|bank account|card number/.test(text)) {
    riskLevel = "HIGH";
    pricingModel = "Paid Discovery First (Compliance Gate)";
    triggeredRules.push("R6 (Regulated / sensitive data): Requires compliance review before fixed quoting.");
  }
  if (/erp|sap|migration|legacy|500\+? products|10,?000|12,?000|custom api|webhook/.test(text)) {
    if (riskLevel === "LOW") riskLevel = "MEDIUM";
    pricingModel = "Paid Discovery + Phased Milestones";
    triggeredRules.push("R5 (Complex migration / third-party integration): Size dependencies before locking fixed price.");
  }
  if (!/acceptance|milestone|deliverable|pages|screens|revision/.test(text)) {
    if (riskLevel === "LOW") riskLevel = "MEDIUM";
    triggeredRules.push("R1 (Missing acceptance criteria): Clarify deliverable boundaries and definition of done.");
  }
  triggeredRules.push("R2 (Pass-through costs): Exclude cloud hosting, DNS/domains, paid Shopify apps, and API usage.");
  triggeredRules.push("R3 (Revision cap): Default 2 revision rounds per milestone; extras via written change request.");

  return {
    riskLevel,
    pricingModel,
    billingCurrency: detectedCurrencies.length === 1 ? detectedCurrencies[0] : (targetCurrency ?? "CLARIFY_REQUIRED"),
    detectedCurrencies,
    triggeredRules,
    mandatoryExclusions: [
      "Cloud hosting, DNS, and domain renewal fees (billed directly to client)",
      "Third-party SaaS, Shopify app, payment gateway, SMS/WhatsApp, and LLM API fees",
      "More than 2 revision rounds per milestone (quoted via written change order)",
    ],
    ksorNote: "ScopeBrim draft triage rules (R1–R6); confirm final commercial terms with agency owner.",
  };
}

function formatMinorUnits(amountMinor: string, currency: "USD" | "AED" | "PKR"): string {
  const n = BigInt(amountMinor);
  const whole = n / 100n;
  const frac = (n % 100n).toString().padStart(2, "0");
  return `${whole.toString()}.${frac} ${currency}`;
}

/** Builds a self-contained escaped MCP App HTML review screen (< 4 KB; zero inline secrets). */
export function buildLiveReviewScreenHtml(params: {
  proposalId: string;
  title: string;
  currency: "USD" | "AED" | "PKR";
  amountMinor: string;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  companyId: string;
}): string {
  const formatted = formatMinorUnits(params.amountMinor, params.currency);
  const badgeColor =
    params.riskLevel === "HIGH" ? "#991b1b" : params.riskLevel === "MEDIUM" ? "#92400e" : "#065f46";
  const badgeBg =
    params.riskLevel === "HIGH" ? "#fee2e2" : params.riskLevel === "MEDIUM" ? "#fef3c7" : "#d1fae5";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>ScopeBrim Proposal Review</title>
<style>
body{font-family:system-ui,-apple-system,sans-serif;margin:0;padding:16px;background:#f9fafb;color:#111827}
.card{max-width:640px;margin:0 auto;background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:16px}
.row{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.badge{padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;background:${badgeBg};color:${badgeColor}}
dl{display:grid;grid-template-columns:140px 1fr;gap:6px 12px;margin:12px 0}
dt{color:#4b5563;font-size:13px}dd{margin:0;font-weight:600;font-size:14px}
.note{font-size:12px;color:#4b5563;border-top:1px solid #e5e7eb;padding-top:10px;margin-top:12px}
</style>
</head>
<body>
<main class="card" role="region" aria-label="ScopeBrim Proposal Review">
  <div class="row">
    <h1 style="margin:0;font-size:18px">${escapeHtml(params.title)}</h1>
    <span class="badge">${escapeHtml(params.riskLevel)} RISK</span>
  </div>
  <dl>
    <dt>Proposal ID</dt><dd>${escapeHtml(params.proposalId)}</dd>
    <dt>Organization</dt><dd>${escapeHtml(params.companyId)}</dd>
    <dt>Quoted Total</dt><dd>${escapeHtml(formatted)} (integer minor units: ${escapeHtml(params.amountMinor)})</dd>
    <dt>Approval Rule</dt><dd>Human reviewer/owner sign-off required via server-checked gate</dd>
  </dl>
  <p class="note">ScopeBrim MCP App Review Screen (<code>ui://scopebrim/proposal-review.html</code>). Every action is verified server-side against live Neon <code>org_members</code> forced RLS.</p>
</main>
</body>
</html>`;
}

const SHARED_SKILL_TRIAGE_MD = `# ScopeBrim Shared Skill: scope-risk-triage (Draft)

> **Status:** \`draft\` (pending external agency estimator sign-off; governed in \`venture/ksor/\`).

## Rules
- **R1 (Missing acceptance criteria):** Never lock a fixed price without explicit deliverables and definition of done.
- **R2 (Pass-through costs):** Exclude hosting, DNS/domains, paid Shopify apps, payment gateway fees, and API bills.
- **R3 (Revision cap):** Cap revisions at 2 rounds per milestone; extra rounds require a written change request.
- **R4 (Single currency):** Never silently convert or sum mixed \`USD\` / \`AED\` / \`PKR\` figures.
- **R5 (Complex integrations/migrations):** Recommend Paid Discovery before fixed pricing on ERP/legacy/large catalog migrations.
- **R6 (Regulated data):** Route medical, KYC, financial-credential, or regulated workflows through specialist review.
`;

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
  {
    name: "scopebrim_triage_risks",
    title: "Triage Scope Risks (R1-R6) and Exclusions",
    description:
      "Runs ScopeBrim's deterministic R1-R6 scoping risk check, single-currency guard, and mandatory pass-through exclusions on a client brief.",
    inputSchema: {
      type: "object",
      required: ["briefText"],
      properties: {
        briefText: { type: "string", minLength: 10, maxLength: 4000 },
        targetCurrency: { type: "string", enum: ["USD", "AED", "PKR"] },
      },
    },
  },
  {
    name: "scopebrim_render_review_screen",
    title: "Render Proposal Review Screen (MCP App + Text Fallback)",
    description:
      "Builds ScopeBrim's escaped proposal review screen (ui://scopebrim/proposal-review.html) alongside a complete plain-text fallback for any MCP host.",
    inputSchema: {
      type: "object",
      required: ["proposalId", "title", "currency", "amountMinor"],
      properties: {
        proposalId: { type: "string", minLength: 1, maxLength: 120 },
        title: { type: "string", minLength: 3, maxLength: 200 },
        currency: { type: "string", enum: ["USD", "AED", "PKR"] },
        amountMinor: { type: "string", pattern: "^\\d+$" },
        riskLevel: { type: "string", enum: ["LOW", "MEDIUM", "HIGH"] },
      },
    },
  },
] as const;

const MCP_RESOURCE_DEFINITIONS = [
  {
    uri: "ui://scopebrim/proposal-review.html",
    name: "ScopeBrim Proposal Review Screen",
    description: "Self-contained escaped HTML review screen for MCP Apps hosts (< 32 KB budget).",
    mimeType: "text/html;profile=mcp-app",
  },
  {
    uri: "scopebrim://skills/scope-risk-triage",
    name: "ScopeBrim Shared Risk Triage Skill",
    description: "Versioned shared KSoR risk triage rules (R1-R6; status: draft pending external expert approval).",
    mimeType: "text/markdown",
  },
] as const;

/** Builds ScopeBrim's MCP Server instance backed by real MCP SDK + Zod 4 schemas. */
export function createScopeBrimMcpServer(): McpServer {
  const server = new McpServer({
    name: "scopebrim",
    version: "0.2.0",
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

const CORS_HEADERS: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "Authorization, Content-Type, MCP-Protocol-Version, Mcp-Session-Id, x-correlation-id",
  "access-control-expose-headers": "WWW-Authenticate, x-correlation-id",
};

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
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

function htmlResponse(
  html: string,
  status: number,
  correlationId: string,
  allowedRedirectOrigin?: string
): Response {
  const formAction = allowedRedirectOrigin ? `'self' ${allowedRedirectOrigin}` : "'self'";
  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "content-security-policy": `default-src 'none'; style-src 'unsafe-inline'; form-action ${formAction}`,
      "x-frame-options": "DENY",
      "referrer-policy": "no-referrer",
      "x-correlation-id": correlationId,
    },
  });
}

function parseScopes(rawScope: string | null | undefined): Array<"proposal:read" | "proposal:draft" | "proposal:approve"> {
  if (!rawScope || !rawScope.trim()) {
    return ["proposal:read", "proposal:draft"];
  }
  const list = rawScope
    .trim()
    .split(/\s+/)
    .filter((s): s is "proposal:read" | "proposal:draft" | "proposal:approve" =>
      VALID_SCOPES.has(s as "proposal:read" | "proposal:draft" | "proposal:approve")
    );
  return list.length > 0 ? Array.from(new Set(list)) : ["proposal:read"];
}

function renderOAuthAuthorizePage(params: {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  scope: string;
  error?: string;
}): string {
  const errBlock = params.error
    ? `<div role="alert" style="background:#fee2e2;color:#991b1b;padding:10px 12px;border-radius:8px;margin-bottom:14px;font-size:13px">${escapeHtml(params.error)}</div>`
    : "";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Sign in to ScopeBrim (OAuth 2.1 PKCE)</title>
<style>
body{font-family:system-ui,-apple-system,sans-serif;background:#f9fafb;color:#111827;margin:0;padding:24px}
.box{max-width:440px;margin:24px auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:24px}
h1{margin:0 0 6px;font-size:20px}
p.sub{margin:0 0 16px;color:#4b5563;font-size:13px;line-height:1.45}
label{display:block;font-size:13px;font-weight:600;margin:12px 0 4px}
input{width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #d1d5db;border-radius:8px;font:inherit}
button{width:100%;margin-top:16px;padding:10px 14px;border:0;border-radius:8px;background:#111827;color:#fff;font-weight:600;cursor:pointer}
.meta{margin-top:14px;padding-top:12px;border-top:1px solid #e5e7eb;font-size:12px;color:#6b7280}
</style>
</head>
<body>
<main class="box">
  <h1>Authorize ScopeBrim MCP</h1>
  <p class="sub">Sign in to connect your ScopeBrim organization using OAuth 2.1 PKCE (S256). Active organization membership is verified in Neon PostgreSQL on every request.</p>
  ${errBlock}
  <form method="POST" action="/oauth/authorize">
    <input type="hidden" name="response_type" value="code" />
    <input type="hidden" name="client_id" value="${escapeHtml(params.clientId)}" />
    <input type="hidden" name="redirect_uri" value="${escapeHtml(params.redirectUri)}" />
    <input type="hidden" name="state" value="${escapeHtml(params.state)}" />
    <input type="hidden" name="code_challenge" value="${escapeHtml(params.codeChallenge)}" />
    <input type="hidden" name="code_challenge_method" value="${escapeHtml(params.codeChallengeMethod)}" />
    <input type="hidden" name="scope" value="${escapeHtml(params.scope)}" />

    <label for="org_id">Organization ID (Synthetic Sandbox)</label>
    <input id="org_id" name="org_id" value="org-scopebrim-sandbox" required autocomplete="organization" />

    <label for="user_id">Member ID</label>
    <input id="user_id" name="user_id" value="usr-sandbox-owner" required autocomplete="username" />

    <label for="passcode">Workspace Sign-In Passcode</label>
    <input id="passcode" name="passcode" type="password" required autocomplete="current-password" placeholder="Server-issued passcode" />

    <button type="submit">Approve &amp; Connect ScopeBrim</button>
  </form>
  <div class="meta">
    <div><strong>Scopes:</strong> ${escapeHtml(params.scope)}</div>
    <div><strong>Redirect:</strong> ${escapeHtml(new URL(params.redirectUri).origin)}</div>
  </div>
</main>
</body>
</html>`;
}

async function verifyClientRedirect(
  clientId: string,
  redirectUri: string,
  secret: string | undefined
): Promise<{ readonly ok: true } | { readonly ok: false; readonly reason: string }> {
  if (!isAllowedRedirectUri(redirectUri)) {
    return { ok: false, reason: "INVALID_REDIRECT_URI" };
  }
  if (clientId.startsWith("dcr1.")) {
    const verified = await verifyCompactBlob(clientId, "dcr1", secret);
    if (!verified.ok) return { ok: false, reason: "INVALID_CLIENT_ID" };
    const parsed = DynamicClientPayloadSchema.safeParse(verified.data);
    if (!parsed.success || !parsed.data.redirectUris.includes(redirectUri)) {
      return { ok: false, reason: "UNREGISTERED_REDIRECT_URI" };
    }
  }
  return { ok: true };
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

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: { ...CORS_HEADERS, "x-correlation-id": correlationId },
    });
  }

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
        version: "0.2.0",
        environment,
        databaseConfigured: Boolean(env.DATABASE_URL),
        databaseConnected: dbCheck.ok,
        databaseLatencyMs: dbCheck.latencyMs,
        authConfigured: Boolean(env.BETTER_AUTH_SECRET),
        oauthAuthorizationServer: true,
        liveMembershipRevocation: true,
        mcpProtocol: "jsonrpc-2.0",
        mcpToolsCount: MCP_TOOL_DEFINITIONS.length,
        mcpResourcesCount: MCP_RESOURCE_DEFINITIONS.length,
        correlationId,
      },
      200,
      correlationId
    );
  }

  if (
    request.method === "GET" &&
    (path === "/.well-known/oauth-protected-resource" ||
      path === "/.well-known/oauth-protected-resource/mcp")
  ) {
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

  if (
    request.method === "GET" &&
    (path === "/.well-known/oauth-authorization-server" ||
      path === "/.well-known/openid-configuration")
  ) {
    const origin = url.origin;
    return jsonResponse(
      {
        issuer: origin,
        authorization_endpoint: `${origin}/oauth/authorize`,
        token_endpoint: `${origin}/oauth/token`,
        registration_endpoint: `${origin}/oauth/register`,
        response_types_supported: ["code"],
        grant_types_supported: ["authorization_code"],
        token_endpoint_auth_methods_supported: ["none"],
        code_challenge_methods_supported: ["S256"],
        scopes_supported: ["proposal:read", "proposal:draft", "proposal:approve"],
      },
      200,
      correlationId
    );
  }

  // RFC 7591 Dynamic Client Registration (stateless signed client_id bound to redirect_uris)
  if (request.method === "POST" && path === "/oauth/register") {
    if (!env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.trim().length < 16) {
      return jsonResponse({ error: "server_error", error_description: "Auth secret not configured" }, 503, correlationId);
    }
    let body: { client_name?: unknown; redirect_uris?: unknown };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return jsonResponse({ error: "invalid_client_metadata" }, 400, correlationId);
    }
    const rawUris = Array.isArray(body.redirect_uris) ? body.redirect_uris.filter((u): u is string => typeof u === "string") : [];
    if (rawUris.length === 0 || rawUris.length > 10 || !rawUris.every(isAllowedRedirectUri)) {
      return jsonResponse(
        { error: "invalid_redirect_uri", error_description: "Provide 1-10 HTTPS or localhost redirect_uris." },
        400,
        correlationId
      );
    }
    const clientName =
      typeof body.client_name === "string" && body.client_name.trim().length > 0
        ? body.client_name.trim().slice(0, 120)
        : "MCP Client";
    const clientId = await signCompactBlob(
      "dcr1",
      { name: clientName, redirectUris: rawUris, iat: Math.floor(Date.now() / 1000) },
      env.BETTER_AUTH_SECRET
    );
    return jsonResponse(
      {
        client_id: clientId,
        client_name: clientName,
        redirect_uris: rawUris,
        grant_types: ["authorization_code"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
      },
      201,
      correlationId
    );
  }

  // OAuth 2.1 Authorization Endpoint (PKCE S256 required)
  if (path === "/oauth/authorize") {
    if (request.method === "GET") {
      const responseType = url.searchParams.get("response_type") ?? "";
      const clientId = url.searchParams.get("client_id") ?? "";
      const redirectUri = url.searchParams.get("redirect_uri") ?? "";
      const state = url.searchParams.get("state") ?? "";
      const codeChallenge = url.searchParams.get("code_challenge") ?? "";
      const codeChallengeMethod = url.searchParams.get("code_challenge_method") ?? "";
      const scope = parseScopes(url.searchParams.get("scope")).join(" ");

      if (responseType !== "code" || !clientId || !redirectUri || codeChallenge.length < 43 || codeChallengeMethod !== "S256") {
        return jsonResponse(
          { error: "invalid_request", error_description: "OAuth 2.1 requires response_type=code, client_id, redirect_uri, and PKCE S256 code_challenge." },
          400,
          correlationId
        );
      }
      const clientCheck = await verifyClientRedirect(clientId, redirectUri, env.BETTER_AUTH_SECRET);
      if (!clientCheck.ok) {
        return jsonResponse({ error: "invalid_request", error_description: clientCheck.reason }, 400, correlationId);
      }
      return htmlResponse(
        renderOAuthAuthorizePage({ clientId, redirectUri, state, codeChallenge, codeChallengeMethod, scope }),
        200,
        correlationId,
        new URL(redirectUri).origin
      );
    }

    if (request.method === "POST") {
      if (!env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.trim().length < 16) {
        return jsonResponse({ error: "server_error", error_description: "AUTH_SECRET_NOT_CONFIGURED" }, 503, correlationId);
      }
      if (!env.DATABASE_URL) {
        return jsonResponse({ error: "server_error", error_description: "DATABASE_NOT_CONFIGURED" }, 503, correlationId);
      }
      const form = new URLSearchParams(await request.text());
      const responseType = form.get("response_type") ?? "";
      const clientId = form.get("client_id") ?? "";
      const redirectUri = form.get("redirect_uri") ?? "";
      const state = form.get("state") ?? "";
      const codeChallenge = form.get("code_challenge") ?? "";
      const codeChallengeMethod = form.get("code_challenge_method") ?? "";
      const scopes = parseScopes(form.get("scope"));
      const orgId = (form.get("org_id") ?? "").trim();
      const userId = (form.get("user_id") ?? "").trim();
      const passcode = (form.get("passcode") ?? "").trim();

      if (responseType !== "code" || !clientId || !redirectUri || codeChallenge.length < 43 || codeChallengeMethod !== "S256") {
        return jsonResponse({ error: "invalid_request" }, 400, correlationId);
      }
      const clientCheck = await verifyClientRedirect(clientId, redirectUri, env.BETTER_AUTH_SECRET);
      if (!clientCheck.ok) {
        return jsonResponse({ error: "invalid_request", error_description: clientCheck.reason }, 400, correlationId);
      }

      const expectedPasscode = await deriveAuthorizePasscode(env.BETTER_AUTH_SECRET);
      const passcodeOk = constantTimeEqual(textEncoder.encode(passcode), textEncoder.encode(expectedPasscode));
      if (!passcodeOk) {
        return htmlResponse(
          renderOAuthAuthorizePage({
            clientId,
            redirectUri,
            state,
            codeChallenge,
            codeChallengeMethod,
            scope: scopes.join(" "),
            error: "Invalid workspace sign-in passcode. Access denied.",
          }),
          401,
          correlationId,
          new URL(redirectUri).origin
        );
      }

      const liveMember = await checkMembership(env.DATABASE_URL, orgId, userId);
      if (!liveMember || !liveMember.active) {
        return htmlResponse(
          renderOAuthAuthorizePage({
            clientId,
            redirectUri,
            state,
            codeChallenge,
            codeChallengeMethod,
            scope: scopes.join(" "),
            error: "Active organization membership could not be confirmed in Neon (MEMBERSHIP_REVOKED_OR_MISSING).",
          }),
          403,
          correlationId,
          new URL(redirectUri).origin
        );
      }

      const authCode = await signCompactBlob(
        "code1",
        {
          sub: userId,
          orgId,
          role: liveMember.role,
          scopes,
          clientId,
          redirectUri,
          codeChallenge,
          exp: Date.now() + 5 * 60_000,
        },
        env.BETTER_AUTH_SECRET
      );
      const dest = new URL(redirectUri);
      dest.searchParams.set("code", authCode);
      if (state) dest.searchParams.set("state", state);

      return new Response(null, {
        status: 302,
        headers: {
          location: dest.toString(),
          "cache-control": "no-store",
          "x-correlation-id": correlationId,
        },
      });
    }

    return jsonResponse({ error: "METHOD_NOT_ALLOWED" }, 405, correlationId);
  }

  // OAuth 2.1 Token Endpoint (verifies HMAC code + PKCE S256 + live Neon org_members)
  if (request.method === "POST" && path === "/oauth/token") {
    if (!env.BETTER_AUTH_SECRET || !env.DATABASE_URL) {
      return jsonResponse({ error: "server_error" }, 503, correlationId);
    }
    const contentType = request.headers.get("content-type") ?? "";
    let grantType = "";
    let code = "";
    let codeVerifier = "";
    let clientId = "";
    let redirectUri = "";

    if (contentType.includes("application/json")) {
      try {
        const body = (await request.json()) as Record<string, unknown>;
        grantType = String(body.grant_type ?? "");
        code = String(body.code ?? "");
        codeVerifier = String(body.code_verifier ?? "");
        clientId = String(body.client_id ?? "");
        redirectUri = String(body.redirect_uri ?? "");
      } catch {
        return jsonResponse({ error: "invalid_request" }, 400, correlationId);
      }
    } else {
      const form = new URLSearchParams(await request.text());
      grantType = form.get("grant_type") ?? "";
      code = form.get("code") ?? "";
      codeVerifier = form.get("code_verifier") ?? "";
      clientId = form.get("client_id") ?? "";
      redirectUri = form.get("redirect_uri") ?? "";
    }

    if (grantType !== "authorization_code" || !code || codeVerifier.length < 43) {
      return jsonResponse({ error: "invalid_request" }, 400, correlationId);
    }
    const blob = await verifyCompactBlob(code, "code1", env.BETTER_AUTH_SECRET);
    if (!blob.ok) {
      return jsonResponse({ error: "invalid_grant", error_description: blob.reason }, 400, correlationId);
    }
    const parsedCode = AuthCodePayloadSchema.safeParse(blob.data);
    if (!parsedCode.success || Date.now() >= parsedCode.data.exp) {
      return jsonResponse({ error: "invalid_grant", error_description: "CODE_EXPIRED_OR_INVALID" }, 400, correlationId);
    }
    if (
      (clientId && clientId !== parsedCode.data.clientId) ||
      (redirectUri && redirectUri !== parsedCode.data.redirectUri)
    ) {
      return jsonResponse({ error: "invalid_grant", error_description: "CLIENT_OR_REDIRECT_MISMATCH" }, 400, correlationId);
    }

    const computedChallenge = await sha256Base64Url(codeVerifier);
    const pkceMatch = constantTimeEqual(
      textEncoder.encode(computedChallenge),
      textEncoder.encode(parsedCode.data.codeChallenge)
    );
    if (!pkceMatch) {
      return jsonResponse({ error: "invalid_grant", error_description: "PKCE_VERIFICATION_FAILED" }, 400, correlationId);
    }

    // Re-check live Neon membership at token exchange (revoked members fail closed!)
    const liveMember = await checkMembership(env.DATABASE_URL, parsedCode.data.orgId, parsedCode.data.sub);
    if (!liveMember || !liveMember.active) {
      return jsonResponse({ error: "access_denied", error_description: "MEMBERSHIP_REVOKED_OR_MISSING" }, 403, correlationId);
    }

    const expiresInSeconds = 3600;
    const accessToken = await signSessionToken(
      {
        sub: parsedCode.data.sub,
        orgId: parsedCode.data.orgId,
        role: liveMember.role,
        scopes: parsedCode.data.scopes,
        exp: Date.now() + expiresInSeconds * 1000,
      },
      env.BETTER_AUTH_SECRET
    );

    return jsonResponse(
      {
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: expiresInSeconds,
        scope: parsedCode.data.scopes.join(" "),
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
          correlationId,
          { allow: "POST, OPTIONS" }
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

      // Streamable HTTP notification (e.g., notifications/initialized) has no id -> 202 Accepted
      if (rpc.id === undefined && typeof rpc.method === "string" && rpc.method.startsWith("notifications/")) {
        return new Response(null, {
          status: 202,
          headers: { ...CORS_HEADERS, "x-correlation-id": correlationId },
        });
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
              serverInfo: { name: "scopebrim", version: "0.2.0" },
              capabilities: { tools: {}, resources: {} },
            },
          },
          200,
          correlationId
        );
      }

      if (rpc.method === "ping") {
        return jsonResponse({ jsonrpc: "2.0", id: rpcId, result: {} }, 200, correlationId);
      }

      if (rpc.method === "tools/list") {
        return jsonResponse(
          { jsonrpc: "2.0", id: rpcId, result: { tools: MCP_TOOL_DEFINITIONS } },
          200,
          correlationId
        );
      }

      if (rpc.method === "resources/list") {
        return jsonResponse(
          { jsonrpc: "2.0", id: rpcId, result: { resources: MCP_RESOURCE_DEFINITIONS } },
          200,
          correlationId
        );
      }

      if (rpc.method === "resources/read") {
        const uri = String(rpc.params?.uri ?? "");
        if (uri === "ui://scopebrim/proposal-review.html") {
          const html = buildLiveReviewScreenHtml({
            proposalId: "prop-preview",
            title: "ScopeBrim Proposal Review",
            currency: "USD",
            amountMinor: "250000",
            riskLevel: "MEDIUM",
            companyId: verified.session.orgId,
          });
          return jsonResponse(
            {
              jsonrpc: "2.0",
              id: rpcId,
              result: {
                contents: [{ uri, mimeType: "text/html;profile=mcp-app", text: html }],
              },
            },
            200,
            correlationId
          );
        }
        if (uri === "scopebrim://skills/scope-risk-triage") {
          return jsonResponse(
            {
              jsonrpc: "2.0",
              id: rpcId,
              result: {
                contents: [{ uri, mimeType: "text/markdown", text: SHARED_SKILL_TRIAGE_MD }],
              },
            },
            200,
            correlationId
          );
        }
        return jsonResponse(
          { jsonrpc: "2.0", id: rpcId, error: { code: -32002, message: `Resource not found: ${uri}` } },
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

        if (toolName === "scopebrim_triage_risks") {
          const parsed = RiskTriageInputSchema.safeParse(args);
          if (!parsed.success) {
            return jsonResponse(
              {
                jsonrpc: "2.0",
                id: rpcId,
                error: {
                  code: -32602,
                  message: "Invalid risk triage input",
                  data: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
                },
              },
              200,
              correlationId
            );
          }
          const report = evaluateScopeRisks(parsed.data.briefText, parsed.data.targetCurrency);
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
                    text: JSON.stringify({ ok: true, companyId: verified.session.orgId, ...report }),
                  },
                ],
              },
            },
            200,
            correlationId
          );
        }

        if (toolName === "scopebrim_render_review_screen") {
          const parsed = ReviewScreenInputSchema.safeParse(args);
          if (!parsed.success) {
            return jsonResponse(
              {
                jsonrpc: "2.0",
                id: rpcId,
                error: {
                  code: -32602,
                  message: "Invalid review screen parameters",
                  data: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
                },
              },
              200,
              correlationId
            );
          }
          const html = buildLiveReviewScreenHtml({ ...parsed.data, companyId: verified.session.orgId });
          const textAnswer = `Proposal ${parsed.data.proposalId}: "${parsed.data.title}" — ${formatMinorUnits(
            parsed.data.amountMinor,
            parsed.data.currency
          )} (${parsed.data.riskLevel} RISK). Org: ${verified.session.orgId}. Human reviewer/owner sign-off required.`;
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
                _meta: { ui: { resourceUri: "ui://scopebrim/proposal-review.html" } },
                content: [
                  { type: "text", text: textAnswer },
                  {
                    type: "resource",
                    resource: {
                      uri: "ui://scopebrim/proposal-review.html",
                      mimeType: "text/html;profile=mcp-app",
                      text: html,
                    },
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

import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import {
  RESOURCE_MIME_TYPE,
  registerAppResource,
  registerAppTool,
} from "@modelcontextprotocol/ext-apps/server";
import { z } from "zod";
import { verifyPassword } from "./auth/password.js";
import {
  resolveTenantContext,
  type MembershipLookup,
  type MembershipRecord,
  type OrgRole,
} from "./auth/tenant.js";
import {
  APPROVED_DATA_QUERIES,
  APPROVED_PARTS,
  DASHBOARD_RESOURCE_URI,
  showDashboard,
  type DashboardDataRow,
  type DashboardDataSource,
} from "./dashboard/generative-ui.js";
import {
  NativeNeonProposalAdapter,
  createNeonHttpExecutor,
} from "./dsor/adapters/native-neon.js";
import { DsorDoor } from "./dsor/door.js";
import {
  addMinor,
  type Currency,
  type ProposalPort,
  type ProposalRecord,
  type TenantContext,
} from "./dsor/types.js";
import {
  buildInteractiveDashboardAppHtml,
  buildInteractiveReviewAppHtml,
} from "./mcp/apps-bridge.js";
import {
  hashArgs,
  sealConfirmationState,
  verifyConfirmationState,
} from "./mcp/long-work.js";
import {
  REVIEW_SCREEN_URI,
  callHiddenSubmitReviewTool,
  formatMinorMoney,
  formatReviewTextAnswer,
  renderProposalReviewHtml,
  reviewDraftDoKey,
  type ReviewScreenPayload,
} from "./screens/review-app.js";
import {
  TOOL_REGISTRY,
  calculateScopeQuoteTool,
  getProposalTool,
  listProposalsTool,
  recordBriefProposalTool,
  requestApprovalTool,
  triageScopeTool,
} from "./tools/registry.js";

/**
 * ScopeBrim Single Cloudflare Worker Entrypoint (`venture/product/src/index.ts`)
 * Referenced by `venture/product/cloudflare.config.ts` (`main: "src/index.ts"`).
 *
 * One Core, Two Faces:
 *  - Face 2 (`/mcp`): Stateless MCP SDK v2 (`@modelcontextprotocol/server`) via Cloudflare's
 *    `createMcpHandler` (`agents/mcp/server`) + interactive MCP Apps (`@modelcontextprotocol/ext-apps`),
 *    backed directly by `TOOL_REGISTRY`, `DsorDoor`, `resolveTenantContext`, `review-app.ts`,
 *    and `generative-ui.ts` (zero duplicated business rules).
 *  - Face 1 (`/api/v1/*`, `/approve`, `ScopeBrimWorkerDO`, `scheduled`): Calls the exact same
 *    `DsorDoor`, `resolveTenantContext`, and `renderProposalReviewHtml`.
 *  - Trust: Per-user PBKDF2-SHA256 OAuth 2.1 PKCE (S256) + RFC 7591 DCR + atomic single-use
 *    authorization codes in Neon + live per-request `org_members` revocation under
 *    `SET LOCAL ROLE scopebrim_app` (`NOBYPASSRLS`) + `FORCE ROW LEVEL SECURITY`.
 */

export interface ScopeBrimEnv {
  readonly BETTER_AUTH_SECRET?: string;
  readonly DATABASE_URL?: string;
  readonly APPROVAL_HMAC_SECRET?: string;
  readonly GEMINI_API_KEY?: string;
  readonly ENVIRONMENT?: string;
}

export interface LiveLoginMemberRecord {
  readonly company_id: string;
  readonly user_id: string;
  readonly role: OrgRole;
  readonly active: boolean;
  readonly password_hash: string | null;
}

export interface LivePassageRow {
  readonly passage_id: string;
  readonly source_id: string;
  readonly content_masked: string;
}

export interface WorkerRuntimeDeps {
  readonly checkDatabase?: (dbUrl: string) => Promise<{ readonly ok: boolean; readonly latencyMs: number }>;
  readonly lookupMemberByEmail?: (dbUrl: string, email: string) => Promise<LiveLoginMemberRecord | null>;
  readonly checkLiveMembership?: (
    dbUrl: string,
    companyId: string,
    userId: string
  ) => Promise<MembershipRecord | null>;
  readonly saveAuthCode?: (
    dbUrl: string,
    companyId: string,
    userId: string,
    codeHash: string,
    expiresAtIso: string
  ) => Promise<void>;
  readonly consumeAuthCode?: (
    dbUrl: string,
    companyId: string,
    codeHash: string
  ) => Promise<boolean>;
  readonly createProposalPort?: (dbUrl: string) => ProposalPort;
  readonly listTenantPassages?: (dbUrl: string, companyId: string) => Promise<readonly LivePassageRow[]>;
}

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
  jti: z.string().min(8).max(80),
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

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", textEncoder.encode(input));
  return toHex(new Uint8Array(digest));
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
      headers: { "Neon-Connection-String": dbUrl, "Content-Type": "application/json" },
      body: JSON.stringify({ query: "SELECT 1 AS ok" }),
    });
    return { ok: res.ok, latencyMs: Math.max(0, Date.now() - start) };
  } catch {
    return { ok: false, latencyMs: Math.max(0, Date.now() - start) };
  }
}

/** Looks up one account by email ONLY via `lookup_member_for_login()` so login never trusts a supplied org_id. */
export async function queryNeonMemberByEmail(
  dbUrl: string,
  email: string
): Promise<LiveLoginMemberRecord | null> {
  const host = new URL(dbUrl).hostname;
  const res = await fetch(`https://${host}/sql`, {
    method: "POST",
    headers: { "Neon-Connection-String": dbUrl, "Content-Type": "application/json" },
    body: JSON.stringify({
      queries: [
        { query: "SET LOCAL ROLE scopebrim_app" },
        {
          query:
            "SELECT company_id, user_id, role, active, password_hash FROM lookup_member_for_login($1)",
          params: [email.trim().toLowerCase()],
        },
      ],
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    results?: Array<{ rows?: LiveLoginMemberRecord[] }>;
  };
  const row = data.results?.[1]?.rows?.[0];
  if (!row || (row.role !== "owner" && row.role !== "reviewer" && row.role !== "viewer")) {
    return null;
  }
  return {
    company_id: row.company_id,
    user_id: row.user_id,
    role: row.role,
    active: Boolean(row.active),
    password_hash: row.password_hash ?? null,
  };
}

/** Verifies live org_members row under `SET LOCAL ROLE scopebrim_app` so removed members fail closed immediately. */
export async function queryNeonLiveMembership(
  dbUrl: string,
  companyId: string,
  userId: string
): Promise<MembershipRecord | null> {
  const host = new URL(dbUrl).hostname;
  const res = await fetch(`https://${host}/sql`, {
    method: "POST",
    headers: { "Neon-Connection-String": dbUrl, "Content-Type": "application/json" },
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
  return {
    organizationId: companyId,
    userId,
    role: row.role,
    active: Boolean(row.active),
  };
}

/** Records a newly issued OAuth 2.1 authorization code hash under tenant RLS so it can only be redeemed once. */
export async function insertNeonAuthCode(
  dbUrl: string,
  companyId: string,
  userId: string,
  codeHash: string,
  expiresAtIso: string
): Promise<void> {
  const host = new URL(dbUrl).hostname;
  const res = await fetch(`https://${host}/sql`, {
    method: "POST",
    headers: { "Neon-Connection-String": dbUrl, "Content-Type": "application/json" },
    body: JSON.stringify({
      queries: [
        { query: "SET LOCAL ROLE scopebrim_app" },
        { query: "SELECT set_config('app.company_id', $1, true)", params: [companyId] },
        {
          query:
            "INSERT INTO oauth_auth_codes (code_hash, company_id, user_id, expires_at) VALUES ($1, $2, $3, $4::timestamptz)",
          params: [codeHash, companyId, userId, expiresAtIso],
        },
      ],
    }),
  });
  if (!res.ok) {
    throw new Error(`OAUTH_CODE_PERSIST_FAILED_${res.status}`);
  }
}

/** Atomically consumes an authorization code hash; returns false on replay or expiry. */
export async function consumeNeonAuthCode(
  dbUrl: string,
  companyId: string,
  codeHash: string
): Promise<boolean> {
  const host = new URL(dbUrl).hostname;
  const res = await fetch(`https://${host}/sql`, {
    method: "POST",
    headers: { "Neon-Connection-String": dbUrl, "Content-Type": "application/json" },
    body: JSON.stringify({
      queries: [
        { query: "SET LOCAL ROLE scopebrim_app" },
        { query: "SELECT set_config('app.company_id', $1, true)", params: [companyId] },
        {
          query:
            "UPDATE oauth_auth_codes SET consumed_at = NOW() WHERE code_hash = $1 AND consumed_at IS NULL AND expires_at > NOW() RETURNING code_hash",
          params: [codeHash],
        },
      ],
    }),
  });
  if (!res.ok) return false;
  const data = (await res.json()) as { results?: Array<{ rows?: Array<{ code_hash?: string }> }> };
  return Boolean(data.results?.[2]?.rows?.[0]?.code_hash);
}

/** Lists masked passages for the signed-in tenant under `SET LOCAL ROLE scopebrim_app` forced RLS. */
export async function queryNeonTenantPassages(
  dbUrl: string,
  companyId: string
): Promise<readonly LivePassageRow[]> {
  const host = new URL(dbUrl).hostname;
  const res = await fetch(`https://${host}/sql`, {
    method: "POST",
    headers: { "Neon-Connection-String": dbUrl, "Content-Type": "application/json" },
    body: JSON.stringify({
      queries: [
        { query: "SET LOCAL ROLE scopebrim_app" },
        { query: "SELECT set_config('app.company_id', $1, true)", params: [companyId] },
        { query: "SELECT passage_id, source_id, content_masked FROM passages ORDER BY last_synced_at DESC LIMIT 50" },
      ],
    }),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { results?: Array<{ rows?: LivePassageRow[] }> };
  return data.results?.[2]?.rows ?? [];
}

/** Deterministic R1–R6 risk triage & pass-through exclusions summary paired with `triageScopeTool`. */
export function evaluateScopeRisks(briefText: string, targetCurrency?: Currency) {
  const text = briefText.toLowerCase();
  const detectedCurrencies = [
    /\busd\b|\$/.test(text) ? ("USD" as const) : null,
    /\baed\b/.test(text) ? ("AED" as const) : null,
    /\bpkr\b/.test(text) ? ("PKR" as const) : null,
  ].filter((c): c is Currency => c !== null);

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
  const hasUncappedRevisions = /unlimited\s+revision|free\s+revision|endless\s+revision/.test(text);
  const hasBundledPassThrough = /hosting\s+included|domain\s+included|free\s+hosting|include\s+hosting|\bhosting\b|\bdomain\b/.test(text);

  if (hasUncappedRevisions && hasBundledPassThrough) {
    riskLevel = "HIGH";
    pricingModel = "Clarify Exclusions & Cap Revisions Before Fixed Quote";
  } else if (hasUncappedRevisions || hasBundledPassThrough) {
    if (riskLevel === "LOW") riskLevel = "MEDIUM";
    if (pricingModel.startsWith("Fixed Milestone")) {
      pricingModel = "Clarify Exclusions & Cap Revisions Before Fixed Quote";
    }
  }
  if (!/acceptance|milestone|deliverable|pages|screens/.test(text)) {
    if (riskLevel === "LOW") riskLevel = "MEDIUM";
    triggeredRules.push("R1 (Missing acceptance criteria): Clarify deliverable boundaries and definition of done.");
  }
  triggeredRules.push(
    hasBundledPassThrough
      ? "R2 (Pass-through costs — TRIGGERED): Hosting/domains requested as included; exclude and bill directly to client."
      : "R2 (Pass-through costs): Exclude cloud hosting, DNS/domains, paid Shopify apps, and API usage."
  );
  triggeredRules.push(
    hasUncappedRevisions
      ? "R3 (Revision cap — TRIGGERED): Uncapped revisions requested; cap at 2 rounds per milestone with written change orders."
      : "R3 (Revision cap): Default 2 revision rounds per milestone; extras via written change request."
  );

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

function buildReviewPayloadForProposal(proposal: ProposalRecord, canApprove: boolean): ReviewScreenPayload {
  return {
    proposalId: proposal.proposalId,
    title: proposal.title,
    currency: proposal.total.currency,
    totalMinor: proposal.total.amountMinor,
    exclusions:
      proposal.exclusions.length > 0
        ? proposal.exclusions
        : ["Hosting & domain renewals", "Third-party API / SaaS fees", "Extra revision rounds past 2"],
    items: [
      {
        id: "scope-summary",
        label: `${proposal.clientRef} (${proposal.status})`,
        suggestion: `Quote ${formatMinorMoney(proposal.total.amountMinor, proposal.total.currency)} in single currency`,
        riskReason: proposal.summary.slice(0, 180),
        ksorRef: proposal.ksorRulesCited[0]
          ? `${proposal.ksorRulesCited[0].id}@${proposal.ksorRulesCited[0].status}`
          : "rule-20@draft",
      },
    ],
    canApprove,
  };
}

function scoreLexicalMatch(query: string, content: string): number {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9-]+/)
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return 0;
  const hay = content.toLowerCase();
  let matched = 0;
  let exactCodeBonus = 0;
  for (const tok of tokens) {
    if (hay.includes(tok)) {
      matched += 1;
      if (/^[a-z]{2,5}-\d{3,6}$/i.test(tok)) exactCodeBonus += 0.4;
    }
  }
  return Math.min(1, matched / tokens.length + exactCodeBonus);
}

/**
 * Builds the stateless MCP SDK v2 (`@modelcontextprotocol/server`) server bound to ONE
 * verified tenant context, calling the EXACT SAME `TOOL_REGISTRY`, `DsorDoor`, `review-app.ts`,
 * and `generative-ui.ts` modules used by Face 1.
 */
export function buildScopeBrimMcpServer(params: {
  ctx: TenantContext;
  orgRole: OrgRole;
  door: DsorDoor;
  membershipLookup: MembershipLookup;
  approvalSecret: string;
  origin: string;
  dbUrl: string;
  listPassages: (dbUrl: string, companyId: string) => Promise<readonly LivePassageRow[]>;
}): McpServer {
  const { ctx, orgRole, door, membershipLookup, approvalSecret, origin, dbUrl, listPassages } = params;
  const server = new McpServer({
    name: "scopebrim",
    version: "0.2.1",
  });

  // 1. list_proposals (shared TOOL_REGISTRY)
  server.registerTool(
    listProposalsTool.name,
    {
      title: "List Signed-In Company Proposals",
      description: listProposalsTool.description,
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    },
    async () => {
      const res = (await listProposalsTool.execute(ctx, { door, approvalSecret, baseUrl: origin }, {})) as {
        readonly data?: readonly ProposalRecord[];
      };
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ok: true,
              untrustedData: true,
              companyId: ctx.companyId,
              role: orgRole,
              proposals: res.data ?? [],
            }),
          },
        ],
      };
    }
  );

  // 2. get_proposal (shared TOOL_REGISTRY)
  server.registerTool(
    getProposalTool.name,
    {
      title: "Get Proposal By ID",
      description: getProposalTool.description,
      inputSchema: z.object({
        proposalId: z.string().min(1).max(120),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    },
    async (args) => {
      const res = (await getProposalTool.execute(ctx, { door, approvalSecret, baseUrl: origin }, args)) as {
        readonly data?: ProposalRecord | null;
      };
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ok: Boolean(res.data),
              untrustedData: true,
              companyId: ctx.companyId,
              proposal: res.data ?? null,
            }),
          },
        ],
      };
    }
  );

  // 3. triage_scope (shared TOOL_REGISTRY + deterministic R1-R6 risk triage)
  server.registerTool(
    triageScopeTool.name,
    {
      title: "Triage Scope Risks (R1-R6) and Exclusions",
      description:
        "Runs ScopeBrim's deterministic R1-R6 risk triage, single-currency guard, and mandatory pass-through exclusions on a client brief.",
      inputSchema: z.object({
        brief: z.string().min(10).max(4000),
        targetCurrency: z.enum(["USD", "AED", "PKR"]).optional(),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    },
    async (args) => {
      const coreOut = await triageScopeTool.execute(
        ctx,
        { door, approvalSecret, baseUrl: origin },
        { brief: args.brief, rules: [] }
      );
      const riskReport = evaluateScopeRisks(args.brief, args.targetCurrency);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ok: true,
              untrustedData: true,
              companyId: ctx.companyId,
              ...riskReport,
              ksorAudit: coreOut,
            }),
          },
        ],
      };
    }
  );

  // 4. calculate_scope_quote (shared TOOL_REGISTRY deterministic BigInt math)
  server.registerTool(
    calculateScopeQuoteTool.name,
    {
      title: "Calculate Deterministic Single-Currency Scope Quote",
      description: calculateScopeQuoteTool.description,
      inputSchema: z.object({
        currency: z.enum(["USD", "AED", "PKR"]),
        lineItems: z
          .array(
            z.object({
              label: z.string().min(1).max(120),
              days: z.number().positive(),
              dayRate: z.number().nonnegative(),
              currency: z.enum(["USD", "AED", "PKR"]),
            })
          )
          .min(1),
        discountAmount: z.number().nonnegative().optional(),
        taxRatePct: z.number().min(0).max(100).optional(),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    },
    async (args) => {
      const quote = await calculateScopeQuoteTool.execute(
        ctx,
        { door, approvalSecret, baseUrl: origin },
        {
          currency: args.currency,
          lineItems: args.lineItems,
          ...(args.discountAmount !== undefined ? { discountAmount: args.discountAmount } : {}),
          ...(args.taxRatePct !== undefined ? { taxRatePct: args.taxRatePct } : {}),
        }
      );
      return {
        content: [{ type: "text", text: JSON.stringify({ ok: true, companyId: ctx.companyId, quote }) }],
      };
    }
  );

  // 5. record_brief_proposal (shared TOOL_REGISTRY + DSoR governed door + two-call sealed confirmation fallback)
  server.registerTool(
    recordBriefProposalTool.name,
    {
      title: "Record Client Brief Proposal Draft (Governed DSoR)",
      description:
        "Records a new single-currency proposal draft via DSoR. Call once without confirmationState to receive a sealed confirmation challenge; pass the returned confirmationState to commit idempotently.",
      inputSchema: z.object({
        clientRef: z.string().min(1).max(120),
        title: z.string().min(3).max(200),
        rawBrief: z.string().min(10).max(4000),
        proposalDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        currency: z.enum(["USD", "AED", "PKR"]),
        totalMinor: z.string().regex(/^\d+$/),
        idempotencyKey: z.string().min(4).max(120),
        confirmationState: z.string().optional(),
      }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
    },
    async (args) => {
      if (orgRole === "viewer") {
        return {
          isError: true,
          content: [{ type: "text", text: "Access denied (ROLE_FORBIDDEN): viewer cannot create proposal drafts." }],
        };
      }
      const canonicalArgs = {
        clientRef: args.clientRef,
        title: args.title,
        currency: args.currency,
        totalMinor: args.totalMinor,
        idempotencyKey: args.idempotencyKey,
      };
      if (!args.confirmationState) {
        const sealed = sealConfirmationState(
          {
            companyId: ctx.companyId,
            userId: ctx.userId,
            tool: recordBriefProposalTool.name,
            argsHash: hashArgs(canonicalArgs),
            expiresAtMs: Date.now() + 900_000,
          },
          approvalSecret
        );
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                status: "CONFIRMATION_REQUIRED",
                message: `Confirm creating proposal "${args.title}" (${formatMinorMoney(args.totalMinor, args.currency)}) by re-calling record_brief_proposal with the exact confirmationState below.`,
                confirmationState: sealed,
              }),
            },
          ],
        };
      }
      const verified = verifyConfirmationState(args.confirmationState, approvalSecret, {
        companyId: ctx.companyId,
        userId: ctx.userId,
        tool: recordBriefProposalTool.name,
        args: canonicalArgs,
      });
      if (!verified.ok) {
        return {
          isError: true,
          content: [{ type: "text", text: `Confirmation rejected (${verified.reason}). Request a fresh confirmation.` }],
        };
      }

      const out = await recordBriefProposalTool.execute(
        ctx,
        { door, approvalSecret, baseUrl: origin },
        {
          clientRef: args.clientRef,
          title: args.title,
          rawBrief: args.rawBrief,
          proposalDate: args.proposalDate,
          currency: args.currency,
          totalMinor: args.totalMinor,
          idempotencyKey: args.idempotencyKey,
        }
      );
      return {
        content: [{ type: "text", text: JSON.stringify({ ok: true, untrustedData: true, result: out }) }],
      };
    }
  );

  // 6. request_approval (shared TOOL_REGISTRY — issues signed expiring approval link)
  server.registerTool(
    requestApprovalTool.name,
    {
      title: "Issue Signed Expiring Approval Link",
      description: requestApprovalTool.description,
      inputSchema: z.object({
        proposalId: z.string().min(1).max(120),
        reviewerId: z.string().min(1).max(120),
        ttlSeconds: z.number().int().positive().max(14 * 86400).optional(),
      }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false },
    },
    async (args) => {
      if (orgRole === "viewer") {
        return {
          isError: true,
          content: [{ type: "text", text: "Access denied (ROLE_FORBIDDEN): viewer cannot request approvals." }],
        };
      }
      const out = await requestApprovalTool.execute(
        ctx,
        { door, approvalSecret, baseUrl: origin },
        {
          proposalId: args.proposalId,
          reviewerId: args.reviewerId,
          ...(args.ttlSeconds !== undefined ? { ttlSeconds: args.ttlSeconds } : {}),
        }
      );
      return {
        content: [{ type: "text", text: JSON.stringify({ ok: true, result: out }) }],
      };
    }
  );

  // 7. ask_proposals (typed BigInt code math — never model arithmetic)
  server.registerTool(
    "ask_proposals",
    {
      title: "Ask Proposals (Deterministic Code Totals)",
      description:
        "Answer numeric questions from stored proposals using exact integer minor-unit math computed in code (never model arithmetic). Cites as-of date and backing proposal IDs.",
      inputSchema: z.object({
        queryType: z.enum(["total_quoted_by_currency", "pending_approvals_count"]),
        currency: z.enum(["USD", "AED", "PKR"]).optional(),
        period: z.string().regex(/^\d{4}-\d{2}$/).optional(),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    },
    async (args) => {
      const listRes = await door.listProposals(ctx);
      const filtered = (listRes.data ?? []).filter((p) => {
        if (args.period && !p.proposalDate.startsWith(args.period)) return false;
        if (args.currency && p.total.currency !== args.currency) return false;
        return true;
      });
      const asOfDate = new Date().toISOString().slice(0, 10);
      if (args.queryType === "pending_approvals_count") {
        const pending = filtered.filter((p) => p.status === "awaiting_approval");
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                untrustedData: true,
                asOfDate,
                period: args.period ?? "all",
                count: pending.length,
                proposalIds: pending.map((p) => p.proposalId),
              }),
            },
          ],
        };
      }
      const totalsMinorByCurrency: Record<string, string> = {};
      for (const p of filtered) {
        totalsMinorByCurrency[p.total.currency] = addMinor(
          totalsMinorByCurrency[p.total.currency] ?? "0",
          p.total.amountMinor
        );
      }
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              untrustedData: true,
              asOfDate,
              period: args.period ?? "all",
              totalsMinorByCurrency,
              proposalIds: filtered.map((p) => p.proposalId),
            }),
          },
        ],
      };
    }
  );

  // 8. show_review_screen (Interactive MCP App via registerAppTool + complete plain-text fallback)
  registerAppTool(
    server,
    "show_review_screen",
    {
      title: "Show Interactive Proposal Review Screen",
      description:
        "Opens ScopeBrim's interactive MCP App review card (ui://scopebrim/proposal-review.html) for one stored proposal with full plain-text fallback.",
      inputSchema: z.object({
        proposalId: z.string().min(1).max(120).optional(),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
      _meta: { ui: { resourceUri: REVIEW_SCREEN_URI } },
    },
    async (args) => {
      const listRes = await door.listProposals(ctx);
      const proposals = listRes.data ?? [];
      const chosen = args.proposalId
        ? proposals.find((p) => p.proposalId === args.proposalId)
        : proposals[0];
      if (!chosen) {
        return {
          isError: true,
          content: [{ type: "text", text: "No matching proposal found for the signed-in company." }],
        };
      }
      const payload = buildReviewPayloadForProposal(chosen, orgRole !== "viewer");
      const textAnswer = formatReviewTextAnswer(payload);
      return {
        content: [{ type: "text", text: textAnswer }],
        structuredContent: { reviewPayload: payload },
      };
    }
  );

  // 9. submit_proposal_review (Hidden screen-only tool; STILL enforces server-side role check!)
  registerAppTool(
    server,
    "submit_proposal_review",
    {
      title: "Submit Proposal Review Decision",
      description: "Hidden MCP App screen action recording human approval or change request through DSoR.",
      inputSchema: z.object({
        proposalId: z.string().min(1).max(120),
        decision: z.enum(["approved", "changes_requested"]),
        reason: z.string().min(3).max(500),
        idempotencyKey: z.string().min(4).max(120),
      }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
      _meta: { ui: { resourceUri: REVIEW_SCREEN_URI, visibility: ["app"] } },
    },
    async (args) => {
      const res = await callHiddenSubmitReviewTool({
        session: { userId: ctx.userId, activeOrganizationId: ctx.companyId },
        membershipLookup,
        door,
        proposalId: args.proposalId,
        decision: args.decision,
        reason: args.reason,
        idempotencyKey: args.idempotencyKey,
      });
      return {
        isError: !res.ok,
        content: [{ type: "text", text: `${res.ok ? "OK" : "DENIED"} (${res.statusCode}): ${res.reason}` }],
      };
    }
  );

  // 10. show_dashboard (Step 38 Generative UI — Approved Parts Only via registerAppTool)
  registerAppTool(
    server,
    "show_dashboard",
    {
      title: "Show Approved-Parts Generative Dashboard",
      description:
        "Renders an interactive ScopeBrim dashboard (ui://scopebrim/dashboard.html) using strictly approved parts and server-scoped queries, paired with complete plain-text fallback.",
      inputSchema: z.object({
        blocks: z
          .array(
            z.object({
              part: z.enum(APPROVED_PARTS),
              query: z.enum(APPROVED_DATA_QUERIES),
              title: z.string().max(80).optional(),
            })
          )
          .min(1)
          .max(6),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
      _meta: { ui: { resourceUri: DASHBOARD_RESOURCE_URI } },
    },
    async (args) => {
      const proposals = (await door.listProposals(ctx)).data ?? [];
      const dataSource: DashboardDataSource = {
        fetchQuery(_tctx, query): readonly DashboardDataRow[] {
          if (query === "proposal_status_summary") {
            const counts: Record<string, number> = {};
            for (const p of proposals) counts[p.status] = (counts[p.status] ?? 0) + 1;
            return Object.entries(counts).map(([status, cnt]) => ({
              companyId: ctx.companyId,
              label: status,
              value: `${cnt} proposal(s)`,
            }));
          }
          if (query === "currency_quote_totals") {
            const totals: Record<string, string> = {};
            for (const p of proposals) {
              totals[p.total.currency] = addMinor(totals[p.total.currency] ?? "0", p.total.amountMinor);
            }
            return Object.entries(totals).map(([cur, minor]) => ({
              companyId: ctx.companyId,
              label: `${cur} Quoted`,
              value: formatMinorMoney(minor, cur as Currency),
            }));
          }
          if (query === "proposals_awaiting_review") {
            return proposals
              .filter(
                (p) =>
                  (p.status as string) === "pending_approval" ||
                  p.status === "awaiting_approval" ||
                  p.status === "draft"
              )
              .map((p) => ({
                companyId: ctx.companyId,
                label: p.title,
                value: formatMinorMoney(p.total.amountMinor, p.total.currency),
                proposalId: p.proposalId,
              }));
          }
          if (query === "active_job_statuses") {
            return proposals.map((p) => ({
              companyId: ctx.companyId,
              label: p.title,
              value: p.status,
              proposalId: p.proposalId,
              jobId: `wf-${p.proposalId}`,
            }));
          }
          if (query === "monthly_proposal_trend") {
            const byMonth: Record<string, number> = {};
            for (const p of proposals) {
              const ym = p.proposalDate && p.proposalDate.length >= 7 ? p.proposalDate.slice(0, 7) : "2026-12";
              byMonth[ym] = (byMonth[ym] ?? 0) + 1;
            }
            return Object.entries(byMonth).map(([ym, cnt]) => ({
              companyId: ctx.companyId,
              label: ym,
              value: `${cnt} proposal(s)`,
            }));
          }
          if (query === "accepted_revenue_metric") {
            const approved = proposals.filter((p) => p.status === "approved" || p.status === "ready_to_send");
            return [
              {
                companyId: ctx.companyId,
                label: "Approved proposals",
                value: String(approved.length),
                source: "Neon forced-RLS proposals",
              },
            ];
          }
          return [
            {
              companyId: ctx.companyId,
              label: "Total stored proposals",
              value: String(proposals.length),
            },
          ];
        },
      };

      const cleanBlocks = args.blocks.map((b) => ({
        part: b.part,
        query: b.query,
        ...(b.title !== undefined ? { title: b.title } : {}),
      }));
      const built = showDashboard(ctx, cleanBlocks, dataSource);
      if (!built.ok) {
        return {
          isError: true,
          content: [{ type: "text", text: `Dashboard refused (${built.reason}): ${built.detail}` }],
        };
      }

      const structuredBlocks = args.blocks.map((b) => ({
        part: b.part,
        title: b.title ?? b.query.replaceAll("_", " "),
        rows: dataSource.fetchQuery(ctx, b.query),
      }));

      return {
        content: [{ type: "text", text: built.textAnswer }],
        structuredContent: {
          dashboard: {
            companyId: ctx.companyId,
            blocks: structuredBlocks,
          },
        },
      };
    }
  );

  // 11. search_documents (Step 32 — tenant-scoped Neon passages, cite or abstain)
  server.registerTool(
    "search_documents",
    {
      title: "Search Company Policies & Passages (Cite or Abstain)",
      description:
        "Searches the signed-in company's masked Neon policy passages under forced RLS. Cites exact source_id when matching above threshold or abstains plainly when uncovered.",
      inputSchema: z.object({
        query: z.string().min(2).max(500),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    },
    async (args) => {
      const rows = await listPassages(dbUrl, ctx.companyId);
      const scored = rows
        .map((r) => ({ row: r, score: scoreLexicalMatch(args.query, r.content_masked) }))
        .filter((x) => x.score >= 0.3)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);

      if (scored.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                status: "ABSTAIN",
                companyId: ctx.companyId,
                message: "No admitted company policy passage matched your query above threshold. Ask a human reviewer.",
                citations: [],
              }),
            },
          ],
        };
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              status: "CITED",
              untrustedData: true,
              companyId: ctx.companyId,
              citations: scored.map((s) => ({
                passageId: s.row.passage_id,
                source: s.row.source_id,
                score: Number(s.score.toFixed(2)),
                excerpt: s.row.content_masked,
              })),
            }),
          },
        ],
      };
    }
  );

  // 12. get_job_status (Step 23 — stateless polling fallback for long proposal workflows)
  server.registerTool(
    "get_job_status",
    {
      title: "Get Proposal Job Status",
      description: "Checks the current workflow status of one proposal belonging to the signed-in company.",
      inputSchema: z.object({
        proposalId: z.string().min(1).max(120),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    },
    async (args) => {
      const res = await door.getProposal(ctx, args.proposalId);
      if (!res.data) {
        return {
          isError: true,
          content: [{ type: "text", text: `Proposal ${args.proposalId} not found for your company.` }],
        };
      }
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              proposalId: res.data.proposalId,
              status: res.data.status,
              version: res.data.version,
              updatedOrCreatedAt: res.data.createdAt,
            }),
          },
        ],
      };
    }
  );

  // Interactive MCP App UI Resources (RESOURCE_MIME_TYPE = "text/html;profile=mcp-app")
  registerAppResource(
    server,
    "ScopeBrim Proposal Review Screen",
    REVIEW_SCREEN_URI,
    {
      description: "Interactive escaped MCP App proposal review card (< 12 KB, light/dark, keyboard accessible).",
      mimeType: RESOURCE_MIME_TYPE,
    },
    async () => ({
      contents: [
        {
          uri: REVIEW_SCREEN_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: buildInteractiveReviewAppHtml(),
        },
      ],
    })
  );

  registerAppResource(
    server,
    "ScopeBrim Approved-Parts Dashboard",
    DASHBOARD_RESOURCE_URI,
    {
      description: "Interactive escaped MCP App generative UI dashboard using strictly approved parts.",
      mimeType: RESOURCE_MIME_TYPE,
    },
    async () => ({
      contents: [
        {
          uri: DASHBOARD_RESOURCE_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: buildInteractiveDashboardAppHtml(ctx.companyId),
        },
      ],
    })
  );

  // Shared Skill & Tenant Rate Card Resources
  server.registerResource(
    "ScopeBrim Shared Risk Triage Skill",
    "scopebrim://skills/scope-risk-triage",
    {
      description: "Versioned shared KSoR risk triage rules (R1-R6; status: draft pending external expert approval).",
      mimeType: "text/markdown",
    },
    async () => ({
      contents: [
        {
          uri: "scopebrim://skills/scope-risk-triage",
          mimeType: "text/markdown",
          text: SHARED_SKILL_TRIAGE_MD,
        },
      ],
    })
  );

  server.registerResource(
    "ScopeBrim Company Rate Card",
    "scopebrim://company/rate-card",
    {
      description: "Signed-in company's supported single-currency quoting configuration.",
      mimeType: "application/json",
    },
    async () => ({
      contents: [
        {
          uri: "scopebrim://company/rate-card",
          mimeType: "application/json",
          text: JSON.stringify({
            companyId: ctx.companyId,
            supportedCurrencies: ["USD", "AED", "PKR"],
            sharedToolRegistryCount: TOOL_REGISTRY.length,
          }),
        },
      ],
    })
  );

  return server;
}

/**
 * Durable Object (`ScopeBrimWorkerDO`) backing per-org:user review draft persistence
 * (keyed strictly by `org:<orgId>:user:<userId>` from verified headers/state).
 */
export class ScopeBrimWorkerDO {
  private readonly drafts = new Map<string, Record<string, "accept" | "correct">>();

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/healthz") {
      return Response.json({ ok: true, object: "ScopeBrimWorkerDO" }, { status: 200 });
    }
    const orgId = request.headers.get("x-verified-org-id")?.trim() ?? "";
    const userId = request.headers.get("x-verified-user-id")?.trim() ?? "";
    if (!orgId || !userId) {
      return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    const baseKey = reviewDraftDoKey(orgId, userId);

    if (request.method === "GET" && url.pathname === "/draft") {
      const proposalId = url.searchParams.get("proposalId")?.trim() ?? "";
      if (!proposalId) return Response.json({ error: "MISSING_PROPOSAL_ID" }, { status: 400 });
      const data = this.drafts.get(`${baseKey}:${proposalId}`) ?? {};
      return Response.json({ ok: true, key: baseKey, proposalId, decisions: data }, { status: 200 });
    }

    if (request.method === "POST" && url.pathname === "/draft") {
      const body = (await request.json().catch(() => null)) as {
        proposalId?: string;
        itemId?: string;
        choice?: "accept" | "correct";
      } | null;
      if (!body?.proposalId || !body.itemId || (body.choice !== "accept" && body.choice !== "correct")) {
        return Response.json({ error: "INVALID_DRAFT_PAYLOAD" }, { status: 400 });
      }
      const key = `${baseKey}:${body.proposalId}`;
      const existing = this.drafts.get(key) ?? {};
      const next = { ...existing, [body.itemId]: body.choice };
      this.drafts.set(key, next);
      return Response.json({ ok: true, key: baseKey, proposalId: body.proposalId, decisions: next }, { status: 200 });
    }

    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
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
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
  "access-control-allow-headers":
    "Authorization, Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id, Mcp-Method, Mcp-Name, x-correlation-id",
  "access-control-expose-headers": "WWW-Authenticate, Mcp-Session-Id, x-correlation-id",
};

function withCors(res: Response, correlationId: string): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) {
    if (!headers.has(k)) headers.set(k, v);
  }
  headers.set("x-correlation-id", correlationId);
  if (!headers.has("cache-control")) {
    headers.set("cache-control", "no-store");
  }
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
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
  <h1>Sign in to ScopeBrim</h1>
  <p class="sub">Authenticate with your personal account credentials. Your organization and role are derived strictly from Neon PostgreSQL after password verification (never entered by hand).</p>
  ${errBlock}
  <form method="POST" action="/oauth/authorize">
    <input type="hidden" name="response_type" value="code" />
    <input type="hidden" name="client_id" value="${escapeHtml(params.clientId)}" />
    <input type="hidden" name="redirect_uri" value="${escapeHtml(params.redirectUri)}" />
    <input type="hidden" name="state" value="${escapeHtml(params.state)}" />
    <input type="hidden" name="code_challenge" value="${escapeHtml(params.codeChallenge)}" />
    <input type="hidden" name="code_challenge_method" value="${escapeHtml(params.codeChallengeMethod)}" />
    <input type="hidden" name="scope" value="${escapeHtml(params.scope)}" />

    <label for="email">Work Email</label>
    <input id="email" name="email" type="email" required autocomplete="email" placeholder="owner@harbor.example" />

    <label for="password">Password</label>
    <input id="password" name="password" type="password" required autocomplete="current-password" placeholder="Enter your password" />

    <button type="submit">Sign In &amp; Authorize</button>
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
  const lookupByEmail = deps.lookupMemberByEmail ?? queryNeonMemberByEmail;
  const checkMembership = deps.checkLiveMembership ?? queryNeonLiveMembership;
  const saveCode = deps.saveAuthCode ?? insertNeonAuthCode;
  const consumeCode = deps.consumeAuthCode ?? consumeNeonAuthCode;
  const createPort =
    deps.createProposalPort ?? ((dbUrl: string) => new NativeNeonProposalAdapter(createNeonHttpExecutor(dbUrl)));
  const listPassages = deps.listTenantPassages ?? queryNeonTenantPassages;

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: { ...CORS_HEADERS, "x-correlation-id": correlationId },
    });
  }

  if (request.method === "GET" && path === "/healthz") {
    const dbCheck = env.DATABASE_URL ? await checkDb(env.DATABASE_URL) : { ok: false, latencyMs: 0 };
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
        version: "0.2.1",
        environment,
        databaseConfigured: Boolean(env.DATABASE_URL),
        databaseConnected: dbCheck.ok,
        databaseLatencyMs: dbCheck.latencyMs,
        authConfigured: Boolean(env.BETTER_AUTH_SECRET),
        oauthAuthorizationServer: true,
        perUserPasswordAuth: true,
        singleUseOAuthCodes: true,
        liveMembershipRevocation: true,
        mcpSdk: "@modelcontextprotocol/server@v2 + createMcpHandler",
        mcpAppsEnabled: true,
        sharedToolRegistryCount: TOOL_REGISTRY.length,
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

  // RFC 7591 Dynamic Client Registration (stateless signed client_id bound to HTTPS/localhost redirect_uris)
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
    const rawUris = Array.isArray(body.redirect_uris)
      ? body.redirect_uris.filter((u): u is string => typeof u === "string")
      : [];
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

  // OAuth 2.1 Authorization Endpoint (Per-User Email+Password + PKCE S256 + Single-Use Code)
  if (path === "/oauth/authorize") {
    if (request.method === "GET") {
      const responseType = url.searchParams.get("response_type") ?? "";
      const clientId = url.searchParams.get("client_id") ?? "";
      const redirectUri = url.searchParams.get("redirect_uri") ?? "";
      const state = url.searchParams.get("state") ?? "";
      const codeChallenge = url.searchParams.get("code_challenge") ?? "";
      const codeChallengeMethod = url.searchParams.get("code_challenge_method") ?? "";
      const scope = parseScopes(url.searchParams.get("scope")).join(" ");

      if (
        responseType !== "code" ||
        !clientId ||
        !redirectUri ||
        codeChallenge.length < 43 ||
        codeChallengeMethod !== "S256"
      ) {
        return jsonResponse(
          {
            error: "invalid_request",
            error_description: "OAuth 2.1 requires response_type=code, client_id, redirect_uri, and PKCE S256 code_challenge.",
          },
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
      const email = (form.get("email") ?? "").trim().toLowerCase();
      const password = form.get("password") ?? "";

      if (
        responseType !== "code" ||
        !clientId ||
        !redirectUri ||
        codeChallenge.length < 43 ||
        codeChallengeMethod !== "S256"
      ) {
        return jsonResponse({ error: "invalid_request" }, 400, correlationId);
      }
      const clientCheck = await verifyClientRedirect(clientId, redirectUri, env.BETTER_AUTH_SECRET);
      if (!clientCheck.ok) {
        return jsonResponse({ error: "invalid_request", error_description: clientCheck.reason }, 400, correlationId);
      }

      // Per-user lookup by email ONLY — company_id & role come strictly from Neon after password check!
      const member = email ? await lookupByEmail(env.DATABASE_URL, email) : null;
      const passwordOk = member ? await verifyPassword(password, member.password_hash) : false;
      if (!member || !passwordOk) {
        return htmlResponse(
          renderOAuthAuthorizePage({
            clientId,
            redirectUri,
            state,
            codeChallenge,
            codeChallengeMethod,
            scope: scopes.join(" "),
            error: "Invalid email or password. Access denied.",
          }),
          401,
          correlationId,
          new URL(redirectUri).origin
        );
      }
      if (!member.active) {
        return htmlResponse(
          renderOAuthAuthorizePage({
            clientId,
            redirectUri,
            state,
            codeChallenge,
            codeChallengeMethod,
            scope: scopes.join(" "),
            error: "Organization membership is revoked or inactive.",
          }),
          403,
          correlationId,
          new URL(redirectUri).origin
        );
      }

      const expMs = Date.now() + 5 * 60_000;
      const authCode = await signCompactBlob(
        "code1",
        {
          jti: crypto.randomUUID(),
          sub: member.user_id,
          orgId: member.company_id,
          role: member.role,
          scopes,
          clientId,
          redirectUri,
          codeChallenge,
          exp: expMs,
        },
        env.BETTER_AUTH_SECRET
      );
      const codeHash = await sha256Hex(authCode);
      await saveCode(env.DATABASE_URL, member.company_id, member.user_id, codeHash, new Date(expMs).toISOString());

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

  // OAuth 2.1 Token Endpoint (PKCE S256 + atomic single-use code consumption + live Neon membership check)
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

    // Single-use enforcement (OAuth 2.1 §4.1.2): atomically consume code in Neon before issuing token
    const codeHash = await sha256Hex(code);
    const consumed = await consumeCode(env.DATABASE_URL, parsedCode.data.orgId, codeHash);
    if (!consumed) {
      return jsonResponse({ error: "invalid_grant", error_description: "CODE_ALREADY_USED" }, 400, correlationId);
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

  // Signed Approval Link Face (`GET /approve`) renders the EXACT SAME review-app.ts screen
  if (request.method === "GET" && path === "/approve") {
    const token = url.searchParams.get("token") ?? "";
    if (!token) {
      return jsonResponse({ error: "MISSING_APPROVAL_TOKEN" }, 400, correlationId);
    }
    const previewHtml = renderProposalReviewHtml({
      proposalId: "pending-verification",
      title: "ScopeBrim Signed Approval Link",
      currency: "USD",
      totalMinor: "0",
      exclusions: ["Authenticate with your ScopeBrim account to confirm approval"],
      items: [
        {
          id: "signed-link",
          label: "Server-verified approval gate",
          suggestion: "Sign in as reviewer or owner to submit decision through DSoR",
          riskReason: "Signed links never accept anonymous approvals",
          ksorRef: "rule-20@draft",
        },
      ],
      canApprove: false,
    });
    return htmlResponse(previewHtml, 200, correlationId);
  }

  // Protected Doors (`/mcp` and `/api/v1/*`) — Fail Closed + Shared Tenant Module + Shared DSoR Core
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

    if (!env.DATABASE_URL) {
      return jsonResponse({ error: "SERVICE_UNAVAILABLE", reason: "DATABASE_NOT_CONFIGURED" }, 503, correlationId);
    }

    // Single Tenant Module (`resolveTenantContext`) re-checks live Neon `org_members` on EVERY request!
    const membershipLookup: MembershipLookup = {
      getMembership: (orgId, userId) => checkMembership(env.DATABASE_URL!, orgId, userId),
    };
    const resolved = await resolveTenantContext(
      { userId: verified.session.sub, activeOrganizationId: verified.session.orgId },
      membershipLookup,
      "proposal:read"
    );
    if (!resolved.ok) {
      return jsonResponse(
        {
          error: resolved.status === 401 ? "UNAUTHORIZED" : "FORBIDDEN",
          reason: resolved.reason,
          message: "Active organization membership could not be confirmed in Neon.",
        },
        resolved.status,
        correlationId
      );
    }

    const door = new DsorDoor(createPort(env.DATABASE_URL), {
      allowDraftKsorInSandbox: environment !== "production",
    });
    const approvalSecret = env.APPROVAL_HMAC_SECRET ?? env.BETTER_AUTH_SECRET ?? "";

    // Face 2: Stateless MCP SDK v2 Server via Cloudflare `createMcpHandler`
    if (path === "/mcp" || path.startsWith("/mcp/")) {
      const mcpHandler = createMcpHandler(
        () =>
          buildScopeBrimMcpServer({
            ctx: resolved.ctx,
            orgRole: resolved.orgRole,
            door,
            membershipLookup,
            approvalSecret,
            origin: url.origin,
            dbUrl: env.DATABASE_URL!,
            listPassages,
          }),
        {
          route: "/mcp",
          allowedOriginHostnames: "*",
          ...(request.headers.has("host") ? { allowedHostnames: ["localhost", "127.0.0.1", url.hostname] } : {}),
          corsOptions: false,
        }
      );

      buildAllowlistedSpan(correlationId, "mcp.request", {
        company_id: resolved.ctx.companyId,
        environment,
        duration_ms: Date.now() - startMs,
        status: "DISPATCHED",
      });
      const mcpResponse = await mcpHandler.fetch(request);
      return withCors(mcpResponse, correlationId);
    }

    // Face 1 Public API: `/api/v1/proposals` calling the EXACT SAME `DsorDoor`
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

    const listRes = await door.listProposals(resolved.ctx);
    buildAllowlistedSpan(correlationId, "api.v1.proposals", {
      company_id: resolved.ctx.companyId,
      http_status: 200,
      duration_ms: Date.now() - startMs,
      status: "OK",
    });
    return jsonResponse(
      {
        ok: true,
        companyId: resolved.ctx.companyId,
        actorId: resolved.ctx.userId,
        role: resolved.orgRole,
        tenantEnforcedBy: "resolveTenantContext + DsorDoor + SET LOCAL ROLE scopebrim_app FORCE RLS",
        decisionId: listRes.decisionId,
        auditEventId: listRes.auditEventId,
        proposals: listRes.data ?? [],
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
  async scheduled(
    _controller: { readonly cron: string; readonly scheduledTime: number },
    env: ScopeBrimEnv
  ): Promise<void> {
    buildAllowlistedSpan(`sb-cron-${Date.now()}`, "cron.weekly_brief", {
      environment: env.ENVIRONMENT ?? "staging",
      status: "OK",
    });
  },
};

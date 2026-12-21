import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { ActionPermission } from "../auth/tenant.js";
import { TOOL_REGISTRY } from "../tools/registry.js";

/**
 * Step 29 — Public API (`/api/v1/`) with Hashed Revocable Company API Keys,
 * OpenAPI 3.1 Generation from TOOL_REGISTRY, Rate Limiting & Signed Webhooks.
 */

export interface StoredApiKey {
  readonly keyId: string;
  readonly companyId: string;
  readonly name: string;
  readonly keyHash: string; // SHA-256 hash ONLY — raw key never stored!
  readonly scopes: readonly ActionPermission[];
  readonly revoked: boolean;
  readonly rateLimitPerMin: number;
}

export function hashApiKey(rawKey: string): string {
  return createHash("sha256").update(rawKey, "utf8").digest("hex");
}

export function signApiWebhook(rawBody: string, secret: string): string {
  return createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
}

export function verifyApiWebhook(rawBody: string, signature: string, secret: string): boolean {
  const expected = signApiWebhook(rawBody, secret);
  const a = Buffer.from(signature, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export class ApiKeyManager {
  private readonly keys = new Map<string, StoredApiKey>();
  private readonly hits = new Map<string, number>();

  /** Creates a key, stores ONLY its SHA-256 hash, and returns the raw key ONCE. */
  issueKey(input: {
    keyId: string;
    companyId: string;
    name: string;
    scopes: readonly ActionPermission[];
    rateLimitPerMin?: number;
  }): { rawKey: string; stored: StoredApiKey } {
    const rawKey = `sb_live_${randomBytes(18).toString("base64url")}`;
    const stored: StoredApiKey = Object.freeze({
      keyId: input.keyId,
      companyId: input.companyId,
      name: input.name,
      keyHash: hashApiKey(rawKey),
      scopes: [...input.scopes],
      revoked: false,
      rateLimitPerMin: input.rateLimitPerMin ?? 60,
    });
    this.keys.set(stored.keyHash, stored);
    return { rawKey, stored };
  }

  revokeKey(companyId: string, keyId: string): boolean {
    for (const [hash, rec] of this.keys.entries()) {
      if (rec.companyId === companyId && rec.keyId === keyId) {
        this.keys.set(hash, Object.freeze({ ...rec, revoked: true }));
        return true;
      }
    }
    return false;
  }

  authorizeRequest(
    rawKey: string,
    requiredScope: ActionPermission,
    requestedCompanyId?: string
  ): { ok: true; companyId: string; keyId: string } | { ok: false; statusCode: 401 | 403 | 429; reason: string } {
    const rec = this.keys.get(hashApiKey(rawKey));
    if (!rec || rec.revoked) {
      return { ok: false, statusCode: 401, reason: "INVALID_OR_REVOKED_KEY" };
    }
    if (requestedCompanyId && requestedCompanyId !== rec.companyId) {
      return { ok: false, statusCode: 403, reason: "CROSS_TENANT_KEY_DENIED" };
    }
    if (!rec.scopes.includes(requiredScope)) {
      return { ok: false, statusCode: 403, reason: `MISSING_SCOPE: ${requiredScope}` };
    }
    const count = (this.hits.get(rec.keyId) ?? 0) + 1;
    if (count > rec.rateLimitPerMin) {
      return { ok: false, statusCode: 429, reason: "RATE_LIMIT_EXCEEDED" };
    }
    this.hits.set(rec.keyId, count);
    return { ok: true, companyId: rec.companyId, keyId: rec.keyId };
  }
}

/**
 * Generates OpenAPI 3.1.0 paths directly from the single shared `TOOL_REGISTRY`.
 */
export function generateOpenApiFromTools() {
  const paths: Record<string, unknown> = {};
  for (const tool of TOOL_REGISTRY) {
    paths[`/api/v1/tools/${tool.name}`] = {
      post: {
        summary: tool.description,
        operationId: tool.name,
        security: [{ bearerApiKey: [] }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: tool.inputSchema } },
        },
        responses: {
          "200": { description: "Executed through DSoR & tenant checks" },
          "401": { description: "Invalid or revoked API key" },
          "403": { description: "Missing scope or cross-tenant denied" },
          "429": { description: "Rate limit exceeded" },
        },
      },
    };
  }
  return {
    openapi: "3.1.0",
    info: { title: "ScopeBrim Public API", version: "1.0.0" },
    paths,
  };
}

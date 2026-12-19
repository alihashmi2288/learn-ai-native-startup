import { createHmac, timingSafeEqual } from "node:crypto";

export interface ApprovalTokenPayload {
  readonly companyId: string;
  readonly proposalId: string;
  readonly reviewerId: string;
  readonly actionHash: string;
  readonly expiresAtMs: number;
}

export type VerifyApprovalResult =
  | { readonly ok: true; readonly payload: ApprovalTokenPayload }
  | { readonly ok: false; readonly reason: "MALFORMED" | "INVALID_SIGNATURE" | "EXPIRED" | "WRONG_REVIEWER" | "WRONG_COMPANY" };

function base64UrlEncode(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

function computeSignature(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

export function signApprovalToken(payload: ApprovalTokenPayload, secret: string): string {
  const body = base64UrlEncode(JSON.stringify(payload));
  const sig = computeSignature(body, secret);
  return `${body}.${sig}`;
}

export function buildApprovalLink(baseUrl: string, token: string): string {
  const trimmed = baseUrl.replace(/\/+$/, "");
  return `${trimmed}/approve?token=${encodeURIComponent(token)}`;
}

export function verifyApprovalToken(
  token: string,
  secret: string,
  expected: { companyId: string; reviewerId: string; nowMs?: number }
): VerifyApprovalResult {
  const parts = token.split(".");
  if (parts.length !== 2) {
    return { ok: false, reason: "MALFORMED" };
  }
  const [body, sig] = parts;
  if (!body || !sig) {
    return { ok: false, reason: "MALFORMED" };
  }

  const expectedSig = computeSignature(body, secret);
  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return { ok: false, reason: "INVALID_SIGNATURE" };
  }

  let payload: ApprovalTokenPayload;
  try {
    payload = JSON.parse(base64UrlDecode(body)) as ApprovalTokenPayload;
  } catch {
    return { ok: false, reason: "MALFORMED" };
  }

  if (
    typeof payload.companyId !== "string" ||
    typeof payload.proposalId !== "string" ||
    typeof payload.reviewerId !== "string" ||
    typeof payload.actionHash !== "string" ||
    typeof payload.expiresAtMs !== "number"
  ) {
    return { ok: false, reason: "MALFORMED" };
  }

  const nowMs = expected.nowMs ?? Date.now();
  if (nowMs > payload.expiresAtMs) {
    return { ok: false, reason: "EXPIRED" };
  }
  if (payload.companyId !== expected.companyId) {
    return { ok: false, reason: "WRONG_COMPANY" };
  }
  if (payload.reviewerId !== expected.reviewerId) {
    return { ok: false, reason: "WRONG_REVIEWER" };
  }

  return { ok: true, payload };
}

import { describe, expect, it } from "vitest";
import type { TenantContext } from "../../src/dsor/types.js";
import {
  PlaceholderMappingStore,
  maskAndRestoreFailClosed,
  maskTextFailClosed,
  type PrivacyFilterBackend,
} from "../../src/privacy/filter.js";

const companyA: TenantContext = { companyId: "company-a", userId: "u-a", role: "owner", verifiedToken: true };
const companyB: TenantContext = { companyId: "company-b", userId: "u-b", role: "owner", verifiedToken: true };

// Unique planted synthetic canary values (NEVER real people!)
const CANARY_NAME = "Zara CanaryPerson";
const CANARY_EMAIL = "canary-991@example.invalid";
const CANARY_PHONE = "555-0199";
const CANARY_ACCOUNT = "0123-4567-8901";
const CANARY_SECRET = "sb_live_canarySecretKey123456";

const WORKING_BACKEND: PrivacyFilterBackend = {
  async detectSpans(text: string) {
    const idx = text.indexOf(CANARY_NAME);
    if (idx === -1) return [];
    return [{ label: "PRIVATE_PERSON", value: CANARY_NAME, start: idx, end: idx + CANARY_NAME.length }];
  },
};

const STOPPED_BACKEND: PrivacyFilterBackend = {
  async detectSpans() {
    throw new Error("CONTAINER_CONNECTION_REFUSED");
  },
};

describe("Step 31 — Privacy Filter, Canary Tests, Fail-Closed & Placeholder Isolation", () => {
  it("strips all planted canaries before text reaches model request or logs", async () => {
    const raw = `Client ${CANARY_NAME}, email ${CANARY_EMAIL}, call ${CANARY_PHONE}, acct ${CANARY_ACCOUNT}, key ${CANARY_SECRET}`;
    const res = await maskTextFailClosed(raw, WORKING_BACKEND);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    for (const canary of [CANARY_NAME, CANARY_EMAIL, CANARY_PHONE, CANARY_ACCOUNT, CANARY_SECRET]) {
      expect(res.sanitizedText).not.toContain(canary);
    }
    expect(res.sanitizedText).toContain("[PRIVATE_PERSON]");
    expect(res.sanitizedText).toContain("[PRIVATE_EMAIL]");
    expect(res.sanitizedText).toContain("[ACCOUNT_NUMBER]");
    expect(res.sanitizedText).toContain("[SECRET]");
  });

  it("fails closed when the privacy filter container is stopped (never sends unfiltered)", async () => {
    const res = await maskTextFailClosed(`Secret brief for ${CANARY_NAME}`, STOPPED_BACKEND);
    expect(res).toEqual({ ok: false, reason: "FILTER_UNAVAILABLE_FAIL_CLOSED" });

    const mappings = new PlaceholderMappingStore();
    const res2 = await maskAndRestoreFailClosed(companyA, `Secret brief for ${CANARY_NAME}`, STOPPED_BACKEND, mappings);
    expect(res2).toEqual({ ok: false, reason: "FILTER_UNAVAILABLE_FAIL_CLOSED" });
  });

  it("restores real values strictly in code for owning company only, and purges expired rows", async () => {
    const mappings = new PlaceholderMappingStore();
    const t0 = Date.UTC(2026, 11, 22, 12, 0, 0);
    const raw = `Pay ${CANARY_NAME} (${CANARY_ACCOUNT})`;

    const res = await maskAndRestoreFailClosed(companyA, raw, WORKING_BACKEND, mappings, t0);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    // Model never sees real values
    expect(res.sanitizedText).not.toContain(CANARY_NAME);
    expect(res.sanitizedText).not.toContain(CANARY_ACCOUNT);

    // Company A restores in code; Company B gets ZERO restored values
    expect(mappings.restoreText(companyA, res.sanitizedText)).toBe(raw);
    expect(mappings.restoreText(companyB, res.sanitizedText)).not.toContain(CANARY_NAME);

    // Expired rows purged cleanly after 7-day retention window
    const purged = mappings.purgeExpired(t0 + 8 * 24 * 60 * 60 * 1000);
    expect(purged).toBe(2);
    expect(mappings.countForCompany("company-a")).toBe(0);
  });
});

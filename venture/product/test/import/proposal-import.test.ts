import { describe, expect, it } from "vitest";
import { FakeProposalAdapter } from "../../src/dsor/adapters/fake.js";
import { DsorDoor } from "../../src/dsor/door.js";
import type { TenantContext } from "../../src/dsor/types.js";
import { importExistingProposalsViaDsor } from "../../src/import/proposal-import.js";

const ownerA: TenantContext = { companyId: "company-a", userId: "u-a", role: "owner", verifiedToken: true };

describe("Step 26 — Validated DSoR Import", () => {
  it("imports valid rows through DSoR and refuses malformed rows cleanly", async () => {
    const port = new FakeProposalAdapter();
    const door = new DsorDoor(port);

    const summary = await importExistingProposalsViaDsor(ownerA, door, [
      {
        clientRef: "acme",
        title: "Prior Storefront",
        summary: "Imported historical proposal",
        proposalDate: "2026-11-15",
        amountMinor: "240000",
        currency: "USD",
        idempotencyKey: "hist-1",
      },
      {
        clientRef: "bad-currency",
        title: "Invalid EUR",
        summary: "Unsupported currency",
        proposalDate: "2026-11-16",
        amountMinor: "100000",
        currency: "EUR",
        idempotencyKey: "hist-2",
      },
      {
        clientRef: "bad-amount",
        title: "Decimal float",
        summary: "Not integer minor units",
        proposalDate: "2026-11-17",
        amountMinor: "100.50",
        currency: "USD",
        idempotencyKey: "hist-3",
      },
      {
        clientRef: "bad-date",
        title: "Bad date",
        summary: "Not YYYY-MM-DD",
        proposalDate: "15/11/2026",
        amountMinor: "100000",
        currency: "AED",
        idempotencyKey: "hist-4",
      },
    ]);

    expect(summary.imported).toBe(1);
    expect(summary.rejected).toBe(3);
    expect(summary.errors.map((e) => e.reason)).toEqual([
      "UNSUPPORTED_CURRENCY",
      "INVALID_AMOUNT_MINOR",
      "INVALID_DATE_FORMAT",
    ]);
    expect((await port.listProposals(ownerA)).length).toBe(1);
    // Evidence written via DSoR (decision + intent + audit)
    expect((await port.listAudit(ownerA)).length).toBe(1);
    expect((await port.listIntents(ownerA)).length).toBe(1);

    // Re-importing the same valid row is idempotent (no duplicates created)
    const replay = await importExistingProposalsViaDsor(ownerA, door, [
      {
        clientRef: "acme",
        title: "Prior Storefront",
        summary: "Imported historical proposal",
        proposalDate: "2026-11-15",
        amountMinor: "240000",
        currency: "USD",
        idempotencyKey: "hist-1",
      },
    ]);
    expect(replay.imported).toBe(1);
    expect((await port.listProposals(ownerA)).length).toBe(1);

    // Cross-tenant isolation: company-b cannot see company-a imported records
    const ownerB: TenantContext = { companyId: "company-b", userId: "u-b", role: "owner", verifiedToken: true };
    expect((await port.listProposals(ownerB)).length).toBe(0);
  });
});

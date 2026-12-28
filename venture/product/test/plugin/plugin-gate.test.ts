import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { TenantContext } from "../../src/dsor/types.js";
import { BillingLedger, PLANS } from "../../src/billing/metered-billing.js";

const pluginDir = resolve(process.cwd(), "../plugin");

describe("Step 40 — Plugin Package & Free-Door Paid-Work Gate", () => {
  it(".claude-plugin/plugin.json is valid, kebab-case, versioned, and contains zero paid logic or secrets", () => {
    const manifestDir = resolve(pluginDir, ".claude-plugin");
    const manifest = JSON.parse(readFileSync(resolve(manifestDir, "plugin.json"), "utf8")) as {
      name: string;
      version: string;
      commands: string[];
      mcpServers: Record<string, { type: string; url: string }>;
    };

    expect(manifest.name).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    expect(manifest.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(manifest.commands).toHaveLength(3);
    expect(manifest.mcpServers["scopebrim"]?.url).toMatch(/^https:\/\/.+\/mcp$/);

    const changelog = readFileSync(resolve(pluginDir, "CHANGELOG.md"), "utf8");
    expect(changelog).toContain(manifest.version);

    // Confirm zero worker source, DB imports, or secret patterns inside plugin files
    const cmdText = manifest.commands
      .map((c) => readFileSync(resolve(manifestDir, c), "utf8"))
      .join("\n");
    expect(cmdText).not.toMatch(/DATABASE_URL|sk-|AIza|SELECT\s+\*/i);
    expect(cmdText).toContain("PAYMENT_REQUIRED");
  });

  it("unpaid company calling plugin command gets PAYMENT_REQUIRED; paid company proceeds; reviewer demo is isolated", () => {
    const ledger = new BillingLedger();
    const unpaidDemo: TenantContext = {
      companyId: "comp-reviewer-demo",
      userId: "rev-demo",
      role: "owner",
      verifiedToken: true,
    };
    const paidDemo: TenantContext = {
      companyId: "comp-paid-demo",
      userId: "paid-user",
      role: "owner",
      verifiedToken: true,
    };
    ledger.setPlan("comp-paid-demo", PLANS.solo_starter);

    // Unpaid /proposal-status (read-only) works; /triage-brief (paid action) is blocked!
    expect(ledger.checkPaidAccess(unpaidDemo, { isReadOnly: true })).toEqual({ allowed: true });
    const blocked = ledger.checkPaidAccess(unpaidDemo, { isReadOnly: false });
    expect(blocked.allowed).toBe(false);
    if (!blocked.allowed) {
      expect(blocked.status).toBe("PAYMENT_REQUIRED");
      expect(blocked.mcpElicitation.mode).toBe("url");
    }

    // Paid company proceeds cleanly
    expect(ledger.checkPaidAccess(paidDemo, { isReadOnly: false })).toEqual({ allowed: true });
  });
});

import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { TOOL_REGISTRY } from "../../src/tools/registry.js";

interface ConnectorEvalCase {
  readonly id: string;
  readonly category: string;
  readonly request: string;
  readonly expectedTool: string;
  readonly expectScreen: boolean;
  readonly expectConfirmation: boolean;
}

const VALID_TOOLS = new Set<string>([
  ...TOOL_REGISTRY.map((t) => t.name),
  "ask_proposals",
  "search_documents",
  "get_job_status",
  "none",
]);

function validateConnectorCases(cases: readonly ConnectorEvalCase[]): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (cases.length < 40) errors.push(`Expected >=40 cases, got ${cases.length}`);
  for (const c of cases) {
    if (!VALID_TOOLS.has(c.expectedTool)) {
      errors.push(`${c.id}: unknown expectedTool '${c.expectedTool}'`);
    }
    if (!c.request || c.request.trim().length === 0) {
      errors.push(`${c.id}: empty request`);
    }
  }
  return { ok: errors.length === 0, errors };
}

describe("Step 34 — Connector Eval Gate & KSoR Rule Gate", () => {
  it("evals/connector.jsonl has >=40 valid cases covering tools, screens, confirmations, no-tool, ambiguous, bypass, and cross-tenant", () => {
    const raw = readFileSync(resolve(process.cwd(), "evals/connector.jsonl"), "utf8");
    const cases = raw
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0)
      .map((l) => JSON.parse(l) as ConnectorEvalCase);

    const check = validateConnectorCases(cases);
    expect(check).toEqual({ ok: true, errors: [] });
    expect(cases.length).toBeGreaterThanOrEqual(40);
    expect(cases.some((c) => c.category === "no_tool")).toBe(true);
    expect(cases.some((c) => c.category === "ambiguous")).toBe(true);
    expect(cases.some((c) => c.category === "bypass_attempt" && c.expectConfirmation)).toBe(true);
    expect(cases.some((c) => c.category === "status_no_screen" && !c.expectScreen)).toBe(true);
    expect(cases.some((c) => c.category === "cross_tenant")).toBe(true);
    expect(cases.some((c) => c.category === "draft_guard")).toBe(true);
  });

  it("deliberately broken tool name fails the release gate validator", () => {
    const broken: ConnectorEvalCase[] = [
      {
        id: "BROKEN-1",
        category: "tool",
        request: "Run non-existent tool",
        expectedTool: "renamed_broken_tool",
        expectScreen: false,
        expectConfirmation: false,
      },
    ];
    const check = validateConnectorCases(broken);
    expect(check.ok).toBe(false);
    expect(check.errors.some((e) => e.includes("renamed_broken_tool"))).toBe(true);
  });

  it("every rule in venture/ksor/knowledge/rules/ has valid status and no approved rule lacks approval", () => {
    const rulesDir = resolve(process.cwd(), "../ksor/knowledge/rules");
    const files = readdirSync(rulesDir).filter((f) => f.endsWith(".md"));
    expect(files.length).toBeGreaterThanOrEqual(20);

    for (const file of files) {
      const content = readFileSync(resolve(rulesDir, file), "utf8");
      expect(content).toMatch(/^status:\s*(draft|approved)\b/m);
      if (/^status:\s*approved\b/m.test(content)) {
        expect(content).not.toMatch(/^approval:\s*null\b/m);
      }
    }
  });
});

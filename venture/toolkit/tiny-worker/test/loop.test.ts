// Offline tests using recorded JSON fixtures — zero API key, zero network.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { calculateCallCostUsd, runAgentLoop } from "../src/loop.ts";
import type { ModelClient, ModelResponse } from "../src/types.ts";

function loadFixture(name: string): ModelResponse[] {
  const path = resolve(import.meta.dirname, "..", "fixtures", name);
  return JSON.parse(readFileSync(path, "utf8")) as ModelResponse[];
}

function createFixtureClient(responses: ModelResponse[], repeatLast = false): ModelClient {
  let index = 0;
  return async () => {
    const picked = responses[index] ?? (repeatLast ? responses[responses.length - 1] : undefined);
    if (!picked) {
      throw new Error(`Fixture ran out of recorded responses at index ${index}`);
    }
    index++;
    return picked;
  };
}

describe("ScopePilot tiny-worker loop", () => {
  it("calls lookupScopeTemplates once with the right input and stops on model_answer", async () => {
    const client = createFixtureClient(loadFixture("recorded-scope.json"));
    const result = await runAgentLoop(
      "Quote a Next.js e-commerce storefront in AED with milestones and exclusions.",
      client,
    );

    expect(result.stopReason).toBe("model_answer");
    expect(result.totalTurns).toBe(2);
    expect(result.toolCalls).toEqual([
      {
        name: "lookupScopeTemplates",
        input: { projectType: "ecommerce_storefront", currency: "AED" },
      },
    ]);
    expect(result.answer).toContain("AED 8,800");
    expect(result.trace).toHaveLength(2);
    expect(result.trace[0]?.toolsRequested).toEqual(["lookupScopeTemplates"]);
    expect(result.trace[1]?.toolsRequested).toEqual([]);
    expect(result.totalCostUsd).toBeGreaterThan(0);
    expect(result.totalCostUsd).toBeLessThan(0.05);
  });

  it("stops at the 5-turn cap when the model keeps requesting a tool", async () => {
    const client = createFixtureClient(loadFixture("loop-forever.json"), true);
    const result = await runAgentLoop("Confusing client brief", client, {
      maxTurns: 5,
      maxCostUsd: 0.05,
    });

    expect(result.stopReason).toBe("turn_cap");
    expect(result.totalTurns).toBe(5);
    expect(result.answer).toBeNull();
    expect(result.toolCalls).toHaveLength(5);
    expect(result.trace).toHaveLength(5);
  });

  it("stops at the $0.05 dollar cap when cost exceeds the limit", async () => {
    const client = createFixtureClient(loadFixture("expensive-run.json"), true);
    const result = await runAgentLoop("Huge brief", client, {
      maxTurns: 5,
      maxCostUsd: 0.05,
    });

    // Each call: 20,000 * $3/M + 500 * $15/M = $0.06 + $0.0075 = $0.0675 > $0.05
    expect(result.stopReason).toBe("dollar_cap");
    expect(result.totalTurns).toBe(1);
    expect(result.totalCostUsd).toBeCloseTo(0.0675, 6);
    expect(result.answer).toBeNull();
  });

  it("calculates token costs accurately", () => {
    // 20,000 input @ $3/M ($0.06) + 1,000 output @ $15/M ($0.015) = $0.075
    expect(calculateCallCostUsd(20_000, 1_000)).toBe(0.075);
  });
});

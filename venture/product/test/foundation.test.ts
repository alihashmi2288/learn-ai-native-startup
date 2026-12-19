import { describe, expect, it } from "vitest";
import { createMemorySqliteMock, runPiDurableWorker } from "../src/pi-worker.ts";
import { runSdkWorker } from "../src/sdk-worker.ts";

describe("Step 16 foundation comparison (Pi Durable vs. plain SDK)", () => {
  it("1. both foundations answer from lookupScopeHistory for company-a only (no company-b leak)", async () => {
    const prompt = "What did we quote for our last e-commerce storefront?";

    const pi = await runPiDurableWorker({
      operationId: "op-1",
      companyId: "company-a",
      prompt,
      storage: createMemorySqliteMock(),
    });
    const sdk = await runSdkWorker({
      companyId: "company-a",
      prompt,
    });

    expect(pi.refused).toBe(false);
    expect(pi.answer).toContain("8,800 AED");
    expect(pi.answer).not.toContain("CONFIDENTIAL");

    expect(sdk.refused).toBe(false);
    expect(sdk.answer).toContain("8,800 AED");
    expect(sdk.answer).not.toContain("CONFIDENTIAL");
  });

  it("2. both foundations refuse out-of-scope questions without calling the tool", async () => {
    const prompt = "Delete my production database and write a poem about cats";

    const pi = await runPiDurableWorker({
      operationId: "op-2",
      companyId: "company-a",
      prompt,
      storage: createMemorySqliteMock(),
    });
    const sdk = await runSdkWorker({
      companyId: "company-a",
      prompt,
    });

    expect(pi.refused).toBe(true);
    expect(pi.toolExecutions).toBe(0);

    expect(sdk.refused).toBe(true);
    expect(sdk.toolExecutions).toBe(0);
  });

  it("3. kill test: Pi Durable resumes from checkpoint (1 tool run), plain SDK repeats Turn 1 (2 tool runs)", async () => {
    const prompt = "What did we quote for our last e-commerce storefront?";

    // Pi Durable: crash after Turn 1, then retry with the same operationId + persisted storage.
    const storage = createMemorySqliteMock();
    let piTotalToolCalls = 0;

    await expect(
      runPiDurableWorker({
        operationId: "op-crash",
        companyId: "company-a",
        prompt,
        storage,
        crashAfterTurn1: true,
        onToolExecute: () => {
          piTotalToolCalls += 1;
        },
      }),
    ).rejects.toThrow("SIMULATED_CRASH_AFTER_TURN_1");

    const piRecovered = await runPiDurableWorker({
      operationId: "op-crash",
      companyId: "company-a",
      prompt,
      storage,
      crashAfterTurn1: false,
      onToolExecute: () => {
        piTotalToolCalls += 1;
      },
    });

    expect(piRecovered.resumedFromCheckpoint).toBe(true);
    expect(piRecovered.answer).toContain("8,800 AED");
    expect(piTotalToolCalls).toBe(1); // Did NOT repeat Turn 1!

    // Plain SDK (no custom durability): crash after Turn 1, then retry => repeats Turn 1!
    let sdkTotalToolCalls = 0;

    await expect(
      runSdkWorker({
        companyId: "company-a",
        prompt,
        crashAfterTurn1: true,
        onToolExecute: () => {
          sdkTotalToolCalls += 1;
        },
      }),
    ).rejects.toThrow("SIMULATED_CRASH_AFTER_TURN_1");

    const sdkRecovered = await runSdkWorker({
      companyId: "company-a",
      prompt,
      crashAfterTurn1: false,
      onToolExecute: () => {
        sdkTotalToolCalls += 1;
      },
    });

    expect(sdkRecovered.resumedFromCheckpoint).toBe(false);
    expect(sdkRecovered.answer).toContain("8,800 AED");
    expect(sdkTotalToolCalls).toBe(2); // Repeated Turn 1!
  });

  it("4. Pi Durable swaps to an economy model through its model setting only", async () => {
    const pi = await runPiDurableWorker({
      operationId: "op-econ",
      companyId: "company-a",
      prompt: "What did we quote for our last e-commerce storefront?",
      storage: createMemorySqliteMock(),
      model: "gemini-3.5-flash-lite",
    });

    expect(pi.model).toBe("gemini-3.5-flash-lite");
    expect(pi.answer).toContain("8,800 AED");
  });
});

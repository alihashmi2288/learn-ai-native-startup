// Custom Promptfoo provider wrapping ScopePilot's tiny-worker agent loop.
// Never logs or commits API keys. Reads GEMINI_API_KEY from local env only.
import { createGeminiClient } from "./src/client.ts";
import { runAgentLoop } from "./src/loop.ts";
import { computeCostUsd } from "./prices.ts";

type ProviderOptions = {
  id?: string;
  config?: {
    model?: string;
    pricingKey?: string;
  };
};

export default class ScopePilotProvider {
  private readonly model: string;
  private readonly pricingKey: string;

  constructor(options: ProviderOptions = {}) {
    this.model = options.config?.model ?? "gemini-3.5-flash-lite";
    this.pricingKey = options.config?.pricingKey ?? "gemini-3.5-flash-lite";
  }

  id(): string {
    return `scopepilot:${this.model}`;
  }

  async callApi(prompt: string): Promise<{
    output: string;
    tokenUsage?: { prompt: number; completion: number; total: number };
    cost?: number;
    metadata?: Record<string, unknown>;
  }> {
    const apiKey = process.env["GEMINI_API_KEY"];
    if (!apiKey) {
      throw new Error(
        "GEMINI_API_KEY missing in environment. Export it locally or load .env before running Promptfoo.",
      );
    }

    const result = await runAgentLoop(prompt, createGeminiClient(apiKey, this.model));
    const inputTokens = result.trace.reduce((sum, t) => sum + t.inputTokens, 0);
    const outputTokens = result.trace.reduce((sum, t) => sum + t.outputTokens, 0);
    const cost = computeCostUsd(this.pricingKey, inputTokens, outputTokens);

    return {
      output: result.answer ?? "",
      tokenUsage: {
        prompt: inputTokens,
        completion: outputTokens,
        total: inputTokens + outputTokens,
      },
      cost,
      metadata: {
        stopReason: result.stopReason,
        totalTurns: result.totalTurns,
        toolCalls: result.toolCalls,
      },
    };
  }
}

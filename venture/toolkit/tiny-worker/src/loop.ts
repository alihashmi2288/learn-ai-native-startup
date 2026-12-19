// The smallest true AI Worker: a model call inside a capped loop.
// Enforces both a turn cap (5 turns) and a dollar cap ($0.05) in code.
import { executeLookupScopeTemplates, LOOKUP_SCOPE_TEMPLATES_TOOL } from "./tool.ts";
import type {
  LoopResult,
  Message,
  ModelClient,
  ToolResultBlock,
  TraceEntry,
} from "./types.ts";

export type PricingRates = {
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
};

// Default published Sonnet-class pricing ($3/M input, $15/M output).
export const DEFAULT_PRICING: PricingRates = {
  inputPerMillionUsd: 3,
  outputPerMillionUsd: 15,
};

export function calculateCallCostUsd(
  inputTokens: number,
  outputTokens: number,
  rates: PricingRates = DEFAULT_PRICING,
): number {
  const inputCost = (inputTokens * rates.inputPerMillionUsd) / 1_000_000;
  const outputCost = (outputTokens * rates.outputPerMillionUsd) / 1_000_000;
  return Number((inputCost + outputCost).toFixed(6));
}

export type LoopOptions = {
  maxTurns?: number;
  maxCostUsd?: number;
  pricing?: PricingRates;
};

export async function runAgentLoop(
  task: string,
  callModel: ModelClient,
  options: LoopOptions = {},
): Promise<LoopResult> {
  // Hard stops enforced by our code — never left to the model prompt.
  const maxTurns = options.maxTurns ?? 5;
  const maxCostUsd = options.maxCostUsd ?? 0.05;
  const pricing = options.pricing ?? DEFAULT_PRICING;

  const messages: Message[] = [{ role: "user", content: task }];
  const tools = [LOOKUP_SCOPE_TEMPLATES_TOOL];
  const trace: TraceEntry[] = [];
  const toolCalls: LoopResult["toolCalls"] = [];

  let totalCostUsd = 0;

  for (let turn = 1; turn <= maxTurns; turn++) {
    const startMs = Date.now();
    const response = await callModel(messages, tools);
    const durationMs = Date.now() - startMs;

    const costUsd = calculateCallCostUsd(
      response.usage.input_tokens,
      response.usage.output_tokens,
      pricing,
    );
    totalCostUsd = Number((totalCostUsd + costUsd).toFixed(6));

    const toolUses = response.content.filter((b) => b.type === "tool_use");
    trace.push({
      turn,
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      costUsd,
      durationMs,
      stopReason: response.stop_reason,
      toolsRequested: toolUses.map((t) => t.name),
    });

    // Enforce dollar cap immediately after accounting for this call.
    if (totalCostUsd > maxCostUsd) {
      return {
        answer: null,
        stopReason: "dollar_cap",
        totalTurns: turn,
        totalCostUsd,
        toolCalls,
        trace,
      };
    }

    // Save the assistant's turn so the next call sees the full conversation.
    messages.push({ role: "assistant", content: response.content });

    // If the model asked for one or more tools, execute them and continue the loop.
    if (response.stop_reason === "tool_use" && toolUses.length > 0) {
      const results: ToolResultBlock[] = toolUses.map((toolUse) => {
        toolCalls.push({ name: toolUse.name, input: toolUse.input });
        const output =
          toolUse.name === LOOKUP_SCOPE_TEMPLATES_TOOL.name
            ? executeLookupScopeTemplates(toolUse.input)
            : JSON.stringify({ error: `Unknown tool: ${toolUse.name}` });
        return {
          type: "tool_result",
          tool_use_id: toolUse.id,
          content: output,
        };
      });

      messages.push({ role: "user", content: results });
      continue;
    }

    // Otherwise the model finished answering (end_turn or max_tokens).
    const finalText = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();

    return {
      answer: finalText || null,
      stopReason: "model_answer",
      totalTurns: turn,
      totalCostUsd,
      toolCalls,
      trace,
    };
  }

  // Reached maxTurns without a final answer.
  return {
    answer: null,
    stopReason: "turn_cap",
    totalTurns: maxTurns,
    totalCostUsd,
    toolCalls,
    trace,
  };
}

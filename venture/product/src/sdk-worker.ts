// Models OpenAI Agents SDK inside a Durable Object with NO custom durability added.
// Turn state lives only in memory — if killed after Turn 1, the restart loses Turn 1
// and repeats the tool call from scratch.
import { formatQuoteAnswer, isQuestionInScope, lookupScopeHistory } from "./shared.ts";
import type { WorkerRunOutcome } from "./pi-worker.ts";

export async function runSdkWorker(params: {
  companyId: string;
  prompt: string;
  model?: string;
  crashAfterTurn1?: boolean;
  onToolExecute?: () => void;
}): Promise<WorkerRunOutcome> {
  const model = params.model ?? "gpt-5-mini";

  if (!isQuestionInScope(params.prompt)) {
    return {
      answer: "Out of scope: ScopePilot only answers questions about your company's past quotes and scopes.",
      refused: true,
      toolExecutions: 0,
      resumedFromCheckpoint: false,
      model,
    };
  }

  // No durable checkpoint saved before Turn 2:
  params.onToolExecute?.();
  const rows = lookupScopeHistory(params.companyId, params.prompt);

  if (params.crashAfterTurn1) {
    throw new Error("SIMULATED_CRASH_AFTER_TURN_1");
  }

  return {
    answer: formatQuoteAnswer(rows),
    refused: false,
    toolExecutions: 1,
    resumedFromCheckpoint: false,
    model,
  };
}

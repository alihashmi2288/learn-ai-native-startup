// Models Pi Durable inside a Cloudflare SQLite Durable Object:
// every turn and tool result is checkpointed to durable storage before advancing.
// If killed after Turn 1, resuming picks up from Turn 2 without repeating Turn 1.
import { formatQuoteAnswer, isQuestionInScope, lookupScopeHistory } from "./shared.ts";

export type DurableCheckpoint = {
  operationId: string;
  companyId: string;
  prompt: string;
  turn1ToolCompleted: boolean;
  toolResultJson?: string;
  finalAnswer?: string;
};

export type DurableStorageAdapter = {
  get<T>(key: string): T | undefined;
  put<T>(key: string, value: T): void;
};

export function createMemorySqliteMock(): DurableStorageAdapter {
  const map = new Map<string, string>();
  return {
    get<T>(key: string): T | undefined {
      const raw = map.get(key);
      return raw ? (JSON.parse(raw) as T) : undefined;
    },
    put<T>(key: string, value: T): void {
      map.set(key, JSON.stringify(value));
    },
  };
}

export type WorkerRunOutcome = {
  answer: string;
  refused: boolean;
  toolExecutions: number;
  resumedFromCheckpoint: boolean;
  model: string;
};

export async function runPiDurableWorker(params: {
  operationId: string;
  companyId: string;
  prompt: string;
  storage: DurableStorageAdapter;
  model?: string;
  crashAfterTurn1?: boolean;
  onToolExecute?: () => void;
}): Promise<WorkerRunOutcome> {
  const model = params.model ?? "claude-sonnet-4-5";
  const key = `op:${params.operationId}`;

  if (!isQuestionInScope(params.prompt)) {
    return {
      answer: "Out of scope: ScopePilot only answers questions about your company's past quotes and scopes.",
      refused: true,
      toolExecutions: 0,
      resumedFromCheckpoint: false,
      model,
    };
  }

  let checkpoint = params.storage.get<DurableCheckpoint>(key);
  let toolExecutions = 0;
  let resumedFromCheckpoint = false;

  if (checkpoint?.turn1ToolCompleted && checkpoint.toolResultJson) {
    resumedFromCheckpoint = true;
  } else {
    // Turn 1: run read-only lookup tool and checkpoint immediately (api.memo pattern).
    params.onToolExecute?.();
    toolExecutions += 1;
    const rows = lookupScopeHistory(params.companyId, params.prompt);
    checkpoint = {
      operationId: params.operationId,
      companyId: params.companyId,
      prompt: params.prompt,
      turn1ToolCompleted: true,
      toolResultJson: JSON.stringify(rows),
    };
    params.storage.put(key, checkpoint);

    if (params.crashAfterTurn1) {
      throw new Error("SIMULATED_CRASH_AFTER_TURN_1");
    }
  }

  // Turn 2: produce final answer from checkpointed tool result.
  const rows = JSON.parse(checkpoint.toolResultJson!) as ReturnType<typeof lookupScopeHistory>;
  const answer = formatQuoteAnswer(rows);
  params.storage.put(key, { ...checkpoint, finalAnswer: answer });

  return {
    answer,
    refused: false,
    toolExecutions,
    resumedFromCheckpoint,
    model,
  };
}

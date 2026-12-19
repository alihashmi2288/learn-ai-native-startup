// Shared types for ScopePilot's tiny agent loop.
// Keeping the model client behind a small interface lets tests run from
// recorded JSON fixtures with zero API key and zero network calls.

export type TextBlock = {
  type: "text";
  text: string;
};

export type ToolUseBlock = {
  type: "tool_use";
  id: string;
  name: string;
  input: Record<string, unknown>;
};

export type ToolResultBlock = {
  type: "tool_result";
  tool_use_id: string;
  content: string;
};

export type ContentBlock = TextBlock | ToolUseBlock | ToolResultBlock;

export type Message = {
  role: "user" | "assistant";
  content: string | ContentBlock[];
};

export type ToolDefinition = {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
};

export type ModelResponse = {
  stop_reason: "end_turn" | "tool_use" | "max_tokens";
  content: Array<TextBlock | ToolUseBlock>;
  usage: {
    input_tokens: number;
    output_tokens: number;
  };
};

export type ModelClient = (
  messages: Message[],
  tools: ToolDefinition[],
) => Promise<ModelResponse>;

export type TraceEntry = {
  turn: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  durationMs: number;
  stopReason: ModelResponse["stop_reason"];
  toolsRequested: string[];
};

export type LoopStopReason = "model_answer" | "turn_cap" | "dollar_cap";

export type LoopResult = {
  answer: string | null;
  stopReason: LoopStopReason;
  totalTurns: number;
  totalCostUsd: number;
  toolCalls: Array<{ name: string; input: Record<string, unknown> }>;
  trace: TraceEntry[];
};

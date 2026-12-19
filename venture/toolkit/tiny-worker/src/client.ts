// Thin HTTP client for the Gemini API (free tier) using built-in fetch.
// Sends GEMINI_API_KEY in the x-goog-api-key header (never in the URL, never logged).
import type {
  ContentBlock,
  Message,
  ModelClient,
  ModelResponse,
  ToolDefinition,
} from "./types.ts";

type GeminiPart =
  | { text: string }
  | {
      functionCall: { name: string; args: Record<string, unknown> };
      thoughtSignature?: string;
    }
  | { functionResponse: { name: string; response: Record<string, unknown> } };

type GeminiContent = {
  role: "user" | "model";
  parts: GeminiPart[];
};

type GeminiApiResponse = {
  candidates?: Array<{
    finishReason?: string;
    content?: {
      parts?: Array<{
        text?: string;
        thoughtSignature?: string;
        functionCall?: {
          name: string;
          args?: Record<string, unknown>;
        };
      }>;
    };
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
  };
};

function toGeminiContents(
  messages: Message[],
  thoughtSignaturesById: Map<string, string>,
): GeminiContent[] {
  // Map tool_use_id -> tool name so functionResponse blocks carry the required name.
  const toolNameById = new Map<string, string>();
  const contents: GeminiContent[] = [];

  for (const msg of messages) {
    if (typeof msg.content === "string") {
      contents.push({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }],
      });
      continue;
    }

    const parts: GeminiPart[] = [];
    for (const block of msg.content as ContentBlock[]) {
      if (block.type === "text") {
        parts.push({ text: block.text });
      } else if (block.type === "tool_use") {
        toolNameById.set(block.id, block.name);
        const signature = thoughtSignaturesById.get(block.id);
        parts.push({
          functionCall: {
            name: block.name,
            args: block.input,
          },
          ...(signature ? { thoughtSignature: signature } : {}),
        });
      } else if (block.type === "tool_result") {
        const name = toolNameById.get(block.tool_use_id) ?? "lookupScopeTemplates";
        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(block.content) as Record<string, unknown>;
        } catch {
          parsed = { result: block.content };
        }
        parts.push({
          functionResponse: {
            name,
            response: parsed,
          },
        });
      }
    }

    if (parts.length > 0) {
      contents.push({
        role: msg.role === "assistant" ? "model" : "user",
        parts,
      });
    }
  }

  return contents;
}

export function createGeminiClient(
  apiKey: string,
  model: string,
): ModelClient {
  // Store Gemini thoughtSignatures per tool_use id inside this client adapter
  // so types.ts and loop.ts stay completely provider-agnostic.
  const thoughtSignaturesById = new Map<string, string>();

  return async (
    messages: Message[],
    tools: ToolDefinition[],
  ): Promise<ModelResponse> => {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: "You are ScopePilot, a concise technical scoping assistant. Always call lookupScopeTemplates first, then write a clear response containing: (1) the estimate in the requested currency, (2) the milestone table or list with days, and (3) the explicit exclusions.",
            },
          ],
        },
        tools: [
          {
            functionDeclarations: tools.map((t) => ({
              name: t.name,
              description: t.description,
              parameters: t.input_schema,
            })),
          },
        ],
        contents: toGeminiContents(messages, thoughtSignaturesById),
        generationConfig: {
          maxOutputTokens: 1024,
        },
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Gemini API error (${res.status}): ${body}`);
    }

    const data = (await res.json()) as GeminiApiResponse;
    const candidate = data.candidates?.[0];
    const parts = candidate?.content?.parts ?? [];

    const content: ModelResponse["content"] = [];
    let sawToolCall = false;
    let callCounter = 1;

    for (const part of parts) {
      if (part.functionCall) {
        sawToolCall = true;
        const callId = `gemini_call_${Date.now()}_${callCounter++}`;
        if (part.thoughtSignature) {
          thoughtSignaturesById.set(callId, part.thoughtSignature);
        }
        content.push({
          type: "tool_use",
          id: callId,
          name: part.functionCall.name,
          input: part.functionCall.args ?? {},
        });
      } else if (typeof part.text === "string" && part.text.length > 0) {
        content.push({
          type: "text",
          text: part.text,
        });
      }
    }

    const stopReason: ModelResponse["stop_reason"] = sawToolCall
      ? "tool_use"
      : candidate?.finishReason === "MAX_TOKENS"
        ? "max_tokens"
        : "end_turn";

    return {
      stop_reason: stopReason,
      content,
      usage: {
        input_tokens: data.usageMetadata?.promptTokenCount ?? 0,
        output_tokens: data.usageMetadata?.candidatesTokenCount ?? 0,
      },
    };
  };
}

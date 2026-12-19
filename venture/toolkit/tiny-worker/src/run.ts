// Runs ScopePilot's tiny worker once on a sample client brief via Gemini API free tier
// and writes trace.json. Never logs or writes your API key.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createGeminiClient } from "./client.ts";
import { runAgentLoop } from "./loop.ts";

// Load local .env file if present (built into Node 24).
try {
  process.loadEnvFile(resolve(".env"));
} catch {
  // No .env file found; fall back to existing environment variables.
}

const apiKey = process.env["GEMINI_API_KEY"];
const model = process.env["GEMINI_MODEL"] ?? "gemini-3.5-flash-lite";

if (!apiKey || apiKey === "your-gemini-api-key-here") {
  console.error(
    "Missing GEMINI_API_KEY. Copy .env.example to .env and add your Google AI Studio free-tier key (no billing enabled).",
  );
  process.exit(1);
}

const task =
  "Client brief: 'Need a Next.js e-commerce storefront with product catalog and cart. Please quote in AED with milestones and explicit exclusions.'";

// Free tier bills $0.00, while runAgentLoop still enforces the 5-turn and $0.05
// estimated-cost caps using DEFAULT_PRICING ($3/M input, $15/M output) so the cap
// guard is always active and visible in the trace.
const result = await runAgentLoop(task, createGeminiClient(apiKey, model));

const tracePayload = {
  provider: "gemini-free-tier",
  model,
  billedCostUsd: 0,
  estimatedCostNote:
    "Gemini API free tier bills $0.00. totalCostUsd and per-turn costUsd reflect estimated equivalent cost at $3/M input and $15/M output used to enforce the $0.05 cap guard.",
  ...result,
};

// Write trace.json without any secret or header data.
writeFileSync(resolve("trace.json"), JSON.stringify(tracePayload, null, 2) + "\n", "utf8");

console.log(`Provider:           gemini-free-tier (${model})`);
console.log(`Stop reason:        ${result.stopReason}`);
console.log(`Total turns:        ${result.totalTurns}`);
console.log(`Billed cost:        $0.00 (free tier)`);
console.log(`Est. guard cost:    $${result.totalCostUsd.toFixed(6)} (cap: $0.05)`);
console.log(`Tool calls:         ${result.toolCalls.length}`);
console.log("\nAnswer:\n" + (result.answer ?? "(none — stopped by cap)"));
console.log("\nTrace saved to trace.json");

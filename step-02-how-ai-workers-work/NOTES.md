Done when: `venture/toolkit/tiny-worker/` runs one ScopeBrim tool (`lookupScopeTemplates`) inside a 5-turn / $0.05 capped agent loop, offline fixture tests pass with zero key, one real run saves `trace.json` with no key inside it, and I explain the six words in my own words.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 02 notes: How AI Workers Work

## What I did

- Built `venture/toolkit/tiny-worker/` (strict TypeScript, Node 24, Vitest):
  - `src/types.ts` — shared types for messages, tools, model responses, trace entries, and loop outcomes.
  - `src/tool.ts` — `lookupScopeTemplates` tool returning synthetic ScopeBrim milestones, multi-currency base estimates (`USD`, `AED`, `PKR`), and explicit exclusions.
  - `src/loop.ts` — `runAgentLoop()` enforcing a **5-turn cap** and **$0.05 cap** in code, plus per-call token cost calculation (`$3/M` input, `$15/M` output default rate) and `trace` collection.
  - `src/client.ts` — thin **Gemini API free-tier** client (`gemini-3.5-flash-lite`) using built-in `fetch` and sending `GEMINI_API_KEY` in the `x-goog-api-key` header (never in the URL, never hard-coded, never logged).
  - `src/run.ts` — CLI runner loading local git-ignored `.env`, running one sample ScopeBrim client brief, and writing `trace.json` with both `billedCostUsd: 0` (free tier) and estimated equivalent cost used by the `$0.05` cap guard.
  - `fixtures/` — recorded JSON fixtures (`recorded-scope.json`, `loop-forever.json`, `expensive-run.json`) for offline, zero-key tests.
  - `test/loop.test.ts` — 4 Vitest tests verifying normal tool call + answer, `turn_cap` stop at 5 turns, `dollar_cap` stop at `$0.05`, and token cost math.
- Logged the provider switch (Anthropic default → Gemini API free tier) honestly in `venture/docs/decision-log.md` to stay within my `$0–$20/month` cap (`AGENTS.md` allows swapping defaults with a written reason when tests still pass, and `docs/quratulain-zero-cost-ai-workflow.md` covers zero-cost routes).
- Verified `.env` is git-ignored and committed only `.env.example` with a placeholder.

## Real run & trace (`trace.json`)

- Provider: **Gemini API free tier** (`gemini-3.5-flash-lite`)
- Monthly workspace spending limit: **$0/month billed** (Google AI Studio / Gemini API free tier, no paid billing enabled; inside my Step 00 cap of `$0–$20/month`).
- Estimated-cost cap guard: `$0.05` max per run (computed at `$3/M` input, `$15/M` output inside `runAgentLoop()` so the cap guard is always active and visible even on a free tier).
- Stop reason: `model_answer` (called `lookupScopeTemplates` on Turn 1 with `{"projectType":"ecommerce_storefront","currency":"AED"}`, returned formatted estimate/milestones/exclusions on Turn 2)
- Total turns: `2` (cap: `5`)
- Billed cost / Est. guard cost: `$0.00` billed (free tier) / `$0.003849` est. guard cost (cap: `$0.05`)
- Output verified in `venture/toolkit/tiny-worker/trace.json` (zero secrets, zero PII; historical real run generated while the project was named **ScopePilot**, kept unmodified after the rename to **ScopeBrim**).
- Fix logged during run: Gemini 3 requires echoing `thoughtSignature` back on `functionCall` parts in Turn 2; added adapter-local signature map inside `src/client.ts` (keeping `types.ts` and `loop.ts` provider-agnostic) and tightened the system instruction after the first Turn 2 returned only `","`.

## The six words (in my own words)

- **Model:** The AI engine that reads input, reasons over context, and chooses what text or tool call to output next.
- **Token:** The small chunks of text (pieces of words/characters) that a model reads, generates, and tracks usage or billing on.
- **Tool:** A controlled function my code exposes so the model can fetch data or perform an action outside its own knowledge.
- **Agent loop:** The repeated cycle where the model asks for a tool, my code runs it and returns the result, and this continues until the model finishes or hits a hard turn/cost cap.
- **MCP server:** A standardized server that exposes tools, resources, and prompts so different AI apps can connect to my backend core.
- **AI Worker:** An application built around a model, tools, and guardrails (caps, auth, tracing) that completes a specific job end to end instead of just chatting.

## Dr. Gilsdorf grades

- **Clarity (9.4/10):** `src/types.ts`, `src/tool.ts`, `src/loop.ts`, `src/client.ts`, and `src/run.ts` are cleanly separated with concise comments; the six words and live run summary in `NOTES.md` are scannable.
- **Testability & safety (9.6/10):** 4/4 offline Vitest tests pass with zero key/network (`model_answer`, 5-turn `turn_cap`, `$0.05` `dollar_cap`, cost math); `.env` is git-ignored; `work-checker` reports 0 secrets and 0 PII across Step 2 and `venture/`.
- **Honesty & reasoning (9.5/10):** Provider switch (`Anthropic → Gemini API free tier`) is logged in `venture/docs/decision-log.md` with cost rationale; `trace.json` separates `$0.00` billed cost from `$0.003849` estimated guard cost; `thoughtSignature` fix and Q11 miss are recorded honestly.

## What I would do differently

- Check available free-tier API providers before writing the initial live client so the first draft matches the budget constraint immediately.

## Practice

Practice: 10 of 11 (1 D, 2 C, 3 A, 4 B, 5 C D, 6 B, 7 A, 8 C, 9 D, 10 A, 11 A)
Missed: 11 (Domain 4, 4.2, re-read What you will build — tool name, description, and typed schema should change first before system-prompt nudges)

## Reflection

- What I learned: Putting hard turn and dollar caps directly in code (`runAgentLoop()`) protects spend far more reliably than prompting the model to stop, and designing a thin provider client lets me swap to the free Gemini API without rewriting the agent loop or tests.
- What was hard, and how I got past it: Not having an Anthropic API key while keeping tests reproducible with zero keys or network calls—I got past it by switching the live client to a free-tier Gemini API key for `trace.json` while keeping all Vitest checks on recorded JSON fixtures (`fixtures/`).
- What I will learn next on my own: How to design tighter tool schemas and error handling so the agent loop recovers cleanly when a tool returns empty or partial scope data.

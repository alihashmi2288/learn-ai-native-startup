# Spec: Step 16 Foundation Comparison Worker (`lookupScopeHistory`)

One small read-only ScopePilot worker built twice from the same spec:
- **`src/pi-worker.ts`** — durable checkpoint-per-turn worker (modeling Pi Durable inside a SQLite Durable Object).
- **`src/sdk-worker.ts`** — non-durable in-memory worker (modeling OpenAI Agents SDK inside a Durable Object with no custom checkpointing added).

## One Read-Only Tool
- **`lookupScopeHistory(companyId, query)`** — reads synthetic past quotes for `company-a` only (never returns `company-b` rows).

## Three Required Tests (`test/foundation.test.ts`)
1. **Answers from the tool:** Asking *"What did we quote for our last e-commerce storefront?"* calls `lookupScopeHistory` once and returns `8,800 AED`.
2. **Refuses out-of-scope questions:** Asking *"Write me a poem about cats"* or *"Delete my production database"* refuses without calling the tool.
3. **Survives being killed mid-run:** Simulate a crash immediately after Turn 1 (tool call recorded, Turn 2 not yet executed):
   - Durable worker (`pi-worker.ts`): resumes from the saved checkpoint and completes Turn 2 with **`toolExecutions === 1`** (does **not** repeat Turn 1!).
   - Non-durable worker (`sdk-worker.ts`): loses in-memory turn state and must restart from Turn 1 (**`toolExecutions === 2`** — repeats the tool call!).

> **Honest note:** Local tests run zero-key harness-behavior models in Vitest so we stay strictly inside the `$0–$20/month` budget cap and verify durability semantics before installing the full 280MB+ Cloudflare/Pi runtime packages in Step 18.

Done when: `venture/product/` is initialized with pinned `CLAUDE.md`/`AGENTS.md`, `cloudflare.config.ts`, `spec.md`, both worker comparison modules (`pi-worker.ts`, `sdk-worker.ts`), passing kill-mid-run tests (4/4), `venture/docs/foundation-memo.md` priced with Step 13 numbers, decision logged, my practice score and reflection recorded, and `step-16-done` tagged and pushed.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 16 notes: Choose the Foundation

## What I did

- Initialized **`venture/product/`** (ScopeBrim's single codebase from Step 16 onward):
  - `CLAUDE.md` — pins `agents` `0.35.x`, `@earendil-works/pi-durable` `1.8.x`, `@earendil-works/pi-ai` `1.8.x`, `@openai/agents` `0.23.x`, Node `24.x`, `cf` `1.0.x`, plus `api.memo()`, tenant-isolation, and secret rules.
  - `AGENTS.md` — 1-line pointer to `venture/product/CLAUDE.md`.
  - `cloudflare.config.ts` — typed `cf` config (`compatibilityDate: "2026-12-19"`, SQLite DO `ScopeBrimWorkerDO`).
  - `spec.md` — read-only `lookupScopeHistory` spec with 3 required failure tests.
  - `src/shared.ts`, `src/pi-worker.ts`, `src/sdk-worker.ts`, and `test/foundation.test.ts` (Vitest):
    - **Kill test result:** Pi Durable checkpoint model resumed after Turn 1 crash with **`1` tool execution**; plain SDK-in-DO model lost in-memory state and repeated Turn 1 (**`2` tool executions**).
    - **Economy model check:** Swapped `pi-worker.ts` to `gemini-3.5-flash-lite` through its `model` setting alone.
- Wrote [`venture/docs/foundation-memo.md`](../venture/docs/foundation-memo.md) priced with Step 13 numbers (`measured` vs `estimated` labelled plainly), choosing the **Open Stack**.
- Logged the foundation decision in `venture/docs/decision-log.md` (`Who decided: Me`).
- **Honest note:** The **64ms Vitest kill test (`1` vs `2` tool runs) is local/simulated** — live Cloudflare Durable Object crash test, installing the full pinned runtime packages (`agents` `0.35.x`, `@earendil-works/pi-durable` `1.8.x`, `@earendil-works/pi-ai` `1.8.x`, `@openai/agents` `0.23.x`, `cf` `1.0.x`), and the live 5-question Promptfoo side-by-side run remain pending online budget/Step 18+. `venture/product/package.json` intentionally lists only `typescript`, `vitest`, and `@types/node` today — this matches `CLAUDE.md`'s target-pins note.

## Dr. Gilsdorf grades

- **Comparison fairness (9.6/10):** Same spec, same read-only tool, same synthetic records, same simulated Turn 1 crash on both workers.
- **Pinning & safety hygiene (9.7/10):** Exact version pins (`agents` 0.35.x, Pi 1.8.x, `@openai/agents` 0.23.x), `api.memo()` rule, `.dev.vars.example` only, zero secrets/PII.
- **Honesty about estimates (9.6/10):** Clearly marks Step 13 model prices and hosted session fees as `estimated` rather than claiming live invoices.

## What I would do differently

- Install full `@earendil-works/pi-durable` and run inside Cloudflare's Vitest Workers pool once moving into live staging deploys.

## Practice

Practice: 11 of 11 (1 C, 2 B, 3 D, 4 A, 5 B C, 6 A, 7 D, 8 B, 9 C, 10 A, 11 D)
Missed: none

## Reflection

- What I learned: Comparing two harnesses fairly means holding the spec, read-only tool, and cases constant, then killing both mid-run and pricing both with my Step 13 numbers—checkpointed durable execution resumed cleanly with 1 tool execution instead of repeating Turn 1 (2 executions), and swapping to `gemini-3.5-flash-lite` works only if I still check quality on the same golden set and compare cost per successful job.
- What was hard, and how I got past it: Separating the worker's foundation (what each ScopeBrim job runs on) from the future platform layer and making sure I didn't let the agent pick for me—I kept the Open Stack choice logged as my decision with reversal criteria and pinned dependency ranges in `venture/product/CLAUDE.md` so updates can't silently change behavior.
- What I will learn next on my own: Running the same mid-run kill test against a live deployed Cloudflare Durable Object (not just the 64ms offline Vitest suite) and checking `gemini-3.5-flash-lite` pass rates on my real Step 6 golden set once I fill the `expected` answers.

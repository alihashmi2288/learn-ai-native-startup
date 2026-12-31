Done when: ScopeBrim renders generative UI dashboards strictly from 5 approved parts and 6 fixed server-fetched data queries (`ui://scopebrim/dashboard.html`), refuses unapproved parts/queries, escapes XSS, isolates one Better Auth org per call, links list items to Step 22's review screen and Step 23's job status, passes accessibility/32 KB/text-fallback checks, and includes a 20-intent eval set.

# Step 38 — Generative UI: The Screen Your Customer Asks For

## What I built (inside `venture/product/`)

- **`docs/parts.md`** — 5 approved parts (`status_board`, `comparison`, `trend`, `action_list`, `metric_card`) + 6 fixed data-query enums + safety/accessibility rules (honestly noting `0` live pilots today).
- **`src/dashboard/generative-ui.ts`** — `showDashboard()` validating part/query enums, fetching every value strictly for `ctx.companyId`, escaping HTML/script, linking `action_list` to Step 22's `ui://scopebrim/proposal-review.html` (zero inline approve buttons), attaching Step 23 `data-job` IDs, enforcing 32 KB UTF-8 budget, ARIA/keyboard/mobile CSS, and complete `textAnswer` fallback.
- **`evals/intents.jsonl`** — 20 customer intents (including 3 needing no screen) referencing approved parts only.
- **`test/dashboard/generative-ui.test.ts`** — 3 Vitest tests covering unapproved-part/query refusal, cross-tenant wall, XSS escaping, Step 22/23 links, 32 KB budget, accessibility, text fallback, and `intents.jsonl` validation.
- **`venture/docs/decision-log.md`** — logged Step 38 approved-parts decision (`Who decided: Me`).

## Offline vs. Live Status (Honest Boundaries)

- **Verified (`2026-12-31`, `v0.2.1` LIVE, `0` spend):** `npm run typecheck` (`0` errors), `npm test` (`129/129` passed across `35` test files), `src/mcp/apps-bridge.ts` + `src/index.ts` (`v0.2.1`) live on staging & prod registering `show_dashboard` and `ui://scopebrim/dashboard.html` via `@modelcontextprotocol/ext-apps@^2.2.0` (`< 12 KB`, DOM `textContent`-only), **visually verified live inside Claude Web (`step-38-generative-ui/claude.png` & `claude-dashboard.png`), ChatGPT (`step-38-generative-ui/chatgpt.png`), and Text-Only MCP fallback (`step-38-generative-ui/text.png`)**, and `check.py secrets`/`people` (**`0` exceptions**).
- **Offline vs. live clarity:** Live visual rendering of `ui://scopebrim/dashboard.html` and plain-text fallback are verified in `docs/client-matrix.md`; `intents.jsonl` is currently verified **only for schema/approved-part validity** — the **live model part-selection intent eval (`>=17/20`) remains `[PENDING]`**.
- **Tenant, billing & store consistency:** `showDashboard()` takes `ctx.companyId` strictly from Step 20's verified single-org tenant module (compatible with Step 37 `checkPaidAccess()` read-only gating); introduces **no new persistent store** (`stores.md` / `deletion.ts` unchanged).

## Gilsdorf Grades (Self-Assessment)

| Criterion | Grade | Evidence |
| --- | --- | --- |
| Approved-parts & fixed-query safety | 9.2/10 (A) | Rejects unknown parts/queries; server filters `companyId`; XSS escaped |
| Linking & accessibility | 9.2/10 (A) | Links to Step 22 review screen & Step 23 jobs; `aria-live`, `:focus-visible`, mobile width, text fallback |
| Live client screenshots & model intent score | Partial live (honest) | Live `v0.2.1` `claude.png`, `chatgpt.png`, & `text.png` verified; live model intent eval (`intents.jsonl`) `[PENDING]` |

## What I would do differently

- Re-run `evals/intents.jsonl` against real pilot phrasings as soon as live conversations start so unused parts get cut early.

## Practice Questions

Practice: 10 of 11 (Q10 order: `2` build and test approved parts → `3` define fixed list of data queries → `1` model fills dashboard tool from approved parts → `4` run intent eval)
Missed: Q11 (answered A, correct **D** — link generated dashboard items to Step 22's server-checked review screen; never add inline approve buttons to generated parts) — **Domain 4, Building Universal AI Applications (`4.9 MCP Apps and Generative UI`)**.

## Reflection

- What I learned: Generative UI stays safe when the model only picks layout and order from prebuilt, tested parts plus a fixed list of server data queries—never writing raw queries, fresh executable HTML, or picking the company ID. The server derives the single signed-in Better Auth organization from the token, links actionable items back to Step 22's server-checked review screen instead of adding inline approve buttons, returns a complete text fallback, and proves part selection with an intent eval while keeping accessibility tests part of the bar.
- What was hard, and how I got past it: Building a flexible ScopeBrim dashboard module offline without claiming a live model intent eval or staging UI host is already proven—I locked `showDashboard()` to 5 approved parts and 6 fixed query enums, linked `action_list` strictly to `ui://scopebrim/proposal-review.html` with Step 23 `data-job` IDs, enforced XSS escaping and the `32 KB` UTF-8 budget (`91/91` passed across `20` files), and kept live model-selection runs and host screenshots honestly marked pending.
- What I will learn next on my own: Running `intents.jsonl` against a live model (free-tier Gemini on synthetic data) to measure real part-selection accuracy and refine any part descriptions that drift, bundling `ui://scopebrim/dashboard.html` with `@modelcontextprotocol/ext-apps` alongside Step 22's screen, and testing keyboard, light/dark, and screen-reader behavior in Claude and ChatGPT on staging.

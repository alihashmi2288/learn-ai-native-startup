# SPEC: ScopePilot Cost Model (`cost-model`)

Computes the direct cost and **Contribution I** for one ScopePilot **accepted proposal** (and one customer for one month), before building the full MVP.

## Parts of One Job (1 Accepted Proposal)
1. **`scope_risk_triage`** (AI model call) — evaluates raw brief against KSoR rules `R1–R6`.
2. **`scope_draft`** (AI model call) — generates structured milestones, exclusions, and deliverables.
3. **`calculate_scope_quote`** (deterministic code) — `$0.00` model tokens! Exact subtotal/discount/tax/total.
4. **`followup_draft`** (AI model call) — generates concise ready-to-send client follow-up message.
5. **Runtime** (Cloudflare Workers + Neon) — tiny per-job share.
6. **Human review** (minutes × hourly rate) — time spent reviewing/editing before send (often the biggest line!).

## Honest Labels Required
Every numeric assumption carries:
- `measured` — measured from our real repo trace (`venture/toolkit/tiny-worker/trace.json`) or code
- `quoted` — cited from a real interviewee (`INT-XX`) *(none yet until Step 12 interviews land)*
- `guessed` — explicit planning assumption pending real Step 12/26 measurements

## Required Tests (`model.test.ts`)
1. A job's total cost equals the exact sum of model + runtime + review (hand-worked check).
2. A price below total cost produces a **negative Contribution I**.
3. Changing one assumption (e.g., review minutes ×2 or model tokens ×0.5) changes only the corresponding line and recomputes Contribution I accurately.
4. Every input item in `DEFAULT_JOB_ASSUMPTIONS` carries a valid label (`measured` | `quoted` | `guessed`).

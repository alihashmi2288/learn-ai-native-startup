# Foundation Memo — ScopePilot (Step 16)

> **Date:** `2026-12-19` · **Decision owner:** `human:founder` (**Me**)  
> **Honest label note:** Token counts from Step 2 `trace.json` are `measured`; the **64ms Vitest kill test (`1` vs `2` tool runs) is local/simulated** (live Cloudflare Durable Object crash test pending Step 18+). Cloud hosting/session fees and Claude Managed Agents session-hour pricing are `estimated` from published references — zero fabricated production invoices.

---

## 1. Cost per Job Comparison (Using Step 13 Job Mix — 1,000 Proposals/Month)

| Foundation | Model Tokens / Job | Infra / Session Fee (Est. / 1,000 Jobs) | Model Lock-In | Crash Behavior (Kill Test) |
| --- | --- | --- | --- | --- |
| **Open Stack (Pi Durable + CF DO + Workflows + Neon)** *(Chosen)* | **`$0.0144`** (`estimated`, Step 13 mix) / `$0.00` free-tier dev | **`~$5–$10 / mo`** (`$0.005–$0.01/job`, Cloudflare Workers/DO + Neon) | **None** — any model via AI Gateway (`gemini-3.5-flash-lite`, Claude, open-weight) | **Resumes from checkpoint (`1` tool execution)** — does not repeat Turn 1 |
| **OpenAI Agents SDK in DO (no custom durability)** | **`$0.0144`** (`estimated`, same mix) | **`~$5–$10 / mo`** + custom durability engineering time | OpenAI-centric adapters (extra work for multi-model) | **Restarts Turn 1 (`2` tool executions)** unless you hand-build checkpointing |
| **Claude Managed Agents (hosted)** | **`$0.0144`** (`estimated`, Claude only) | **Higher session/hosting fee** *(estimated `+$50–$90/mo` at 1,000 jobs/mo from hosted runtime tier — verify live pricing page before committing)* | **Claude-only** | Durable (managed by Anthropic), least ops burden |

---

## 2. Economy Model Check

- Moving `pi-worker.ts` to **`gemini-3.5-flash-lite`** via its `model` setting alone kept the exact same tool/checkpoint behavior (`test/foundation.test.ts` Test 4).
- **Cost delta:** `$0.0002` per `followup_draft` call vs. `$0.0074` on Sonnet-class reference (**~37× cheaper per call** on economy tasks). Full 5-question live Promptfoo accuracy score remains pending filled `golden/cases.jsonl` `expected` answers (Step 6).

---

## 3. Decision (My Choice First)

**Chosen Production & Reference Stack:** **Open Stack — Pi Durable (`agents` 0.35.x + `@earendil-works/pi-durable` 1.8.x + `@earendil-works/pi-ai` 1.8.x) in Cloudflare Durable Objects, Cloudflare Workflows, Neon Postgres (forced RLS), and stateless MCP (`createMcpHandler`).**

**Why:**
1. **Fits `$0–$20/month` budget cap:** Free tiers cover dev/toolkit; paid scale starts cheap without hosted per-session-hour fees.
2. **Model independence:** Lets ScopePilot route cheap tasks (`followup_draft`, formatting) to `gemini-3.5-flash-lite` and hard scoping tasks to stronger models without rewriting the harness.
3. **Built-in durability:** Checkpoints every turn in SQLite DO storage so crashes/waits never repeat side effects or bill idle compute.
4. **Universal AI Application fit:** One Cloudflare Worker hosts **both** the standalone AI Worker and the stateless MCP connector (`/mcp`).

**Co-founder's strongest argument for the alternative (Claude Managed Agents):**
> As a solo founder spending 15–20 hrs/week, your scarcest resource is attention — not $50–$90/month of hosting fees. Renting Claude Managed Agents eliminates one-way Pi 1.8 SQLite migrations, DO lifecycle bugs, and harness maintenance so you can put those hours into winning paying agencies.

*My answer:* With my strict `$0–$20/month` pre-revenue cap and no Anthropic API key yet, hosted session fees plus Claude-only lock-in fail today's budget constraint. Revisit the moment revenue covers hosted fees *or* ops eat `>10 hrs/mo`.

---

## 4. What Would Change This Choice

- **Switch to Claude Managed Agents** if: operating the open stack (DO migrations, Workflows, RLS, ops) eats **>10 hrs/month** of solo-founder time *once revenue supports hosted fees*, AND customers don't require non-Claude models.
- **Upgrade/swap model routing** if: live Step 6/34 evals show `gemini-3.5-flash-lite` causes rework that lifts `computeEffectiveCostPerJob()` above a stronger model.

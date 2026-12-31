# Next 90 Days — ScopeBrim (`venture/docs/next-90-days.md`)

> **Only THREE priorities** — chosen directly from `scale-gate.md`, `moat.md` (`Data = 0/3` weakest), and `plan.md` (`$0–$20/mo` bootstrap). Anything that looks like premature expansion (new segments, paid ads, VC pitches, custom on-prem, or 20 side projects) is **blocked**.

## Priority 1 — Validate Demand & Win First 2 Real Agency Pilots (Days 1–45)
- **Why:** Fixes the single biggest evidence gap (`0` signed pilots, `Data` moat `0/3`, `HOLD` gates; `10/10` real Karachi interviews & `5/5` recalled prototype feedback completed `2026-12-31`).
- **Exact actions:**
  - *(Completed `2026-12-31`)* Held **10 real anonymized Karachi agency interviews** (`INT-01`–`INT-10`, incl. `5` strangers, pre-Q1 consent, Urdu→EN disclosed) + logged `P-01`–`P-05` prototype feedback (`solution-concept.md` v2). Follow up with 5 silent watch-only behaviour sessions & actual Q8 `$` tool spend.
  - Complete **Experiment 01 properly** (`30/50` compliant Instagram DMs + `19` follow-ups + `~6.5–7.5` founder hrs already logged `2026-12-31`; finish remaining **20/50** firms — **zero** DE/IT/ES/UAE cold lists, follow-up **2 working days later**, add final founder hours + tool spend in `experiment-01.md`).
  - Sign **2 one-page Contracts of Success** run inside the live deployed product (Paid AI tier + DPA) — top candidates from Step 12: `INT-03`, `05`, `07`, `09`, `10`.
- **Measure of success (Target date: `2027-02-13`):** `>= 2` signed real-agency pilots completing real proposals through deployed ScopeBrim + real `usage_events`, real QA minutes, and real CAC recorded.

## Priority 2 — Close Remaining Live Host, Red-Team & Legal Gates (Days 15–60)
- **Why:** Turns our live deployed Cloudflare/Neon `v0.2.1` core (`129/129` tests across `35` files) into complete live host & external-review proof across all 5 tests of a Universal AI Application.
- **Exact actions:**
  - *(Completed `2026-12-30`–`31`)* Upgraded `venture/product/` to TypeScript 7.1.2, Zod 4.6.7, Vitest 5.1.2, `@modelcontextprotocol/server@^2.6.0`, `agents@^0.39.0` (`createMcpHandler`), `@modelcontextprotocol/ext-apps@^2.2.0`; deployed unified **`v0.2.1`** Cloudflare staging (`527a83db`) & prod (`76ab5957`, `0` rows) Workers with `ScopeBrimWorkerDO` + Monday Cron on **isolated Neon PostgreSQL 18 `staging` & `production` branches** (`9` Forced-RLS tables, `NOBYPASSRLS`, per-user PBKDF2-SHA256 OAuth + single-use `oauth_auth_codes`, live `cross-tenant-isolation.png`), verified **Claude Web (`claude.png`, `claude-dashboard.png`, `claude-confirmation.png`), ChatGPT (`chatgpt.png`), Text-Only (`text.png`), & Skills over MCP (`skills.png`)**, `200`-tx live Neon load run, `30×` live Worker burst, `9/9` live automated staging red-team probe, live Neon Console PITR restore drill, live signed HTTPS webhook, `100/100` regional privacy regex eval, live 2-model Workers AI switch drill (`qwen2.5-coder-32b` `20/20`), and independent ChatGPT second-AI audit (`second-ai-review.md`).
  - Close remaining live checks: `claude-desktop.png`, live **Promptfoo red-team & Anthropic API connector eval** (`ANTHROPIC_API_KEY`), live Cloudflare Privacy Container NER & Workflows binding (Workers Paid plan), Neon `neondb_owner` password rotation, and external human security + lawyer review (`privacy-notice.md` / `terms.md` / `payments-from-abroad.md`).
- **Measure of success (Target date: `2027-02-28`):** All 5 Universal AI Application tests verified live on staging/prod, raw anonymized eval reports committed, and `unit-economics.md` reconciled against real Month-1 bills.

## Priority 3 — Expert Rules, Real Moat & Week-Away Test (Days 45–90)
- **Why:** Unlocks Scale Gate Parts 1 & 2 (`org-scopebrim-internal` + `Data` moat + `KSoR` expert sign-off).
- **Exact actions:**
  - Have a practising senior agency estimator review our **23** draft `KSoR` rules (`rule-01`–`rule-23`) and add the remaining **`13/20` real hard scoping cases** (`EX-01`–`EX-07` already collected from a working agency owner); benchmark worker vs. plain Claude on all 20 real cases.
  - Assign & brief a real backup approver for `SEV-0` (`15 min`) and `>$10` refund (`120 min`) escalations.
  - Take the **real 5-working-day unreachable week away**, log every stall in [week-away.md](operations/week-away.md), fix what broke, and re-score [moat.md](moat.md) (`2027-02-01+`).
- **Measure of success (Target date: `2027-03-30`):** ≥20 real expert cases benchmarked, week-away log completed honestly with fixes *(all 7 defence videos for Steps 6, 15, 24, 27, 35, 42, 51 are already live on YouTube without sign-in)*.

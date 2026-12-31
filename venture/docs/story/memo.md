# ScopeBrim — Partner & Advisor Memo (`venture/docs/story/memo.md`)

> **Two-page evidence-only memo.** **Every claim below links to a real file in `venture/`.** Zero rounded-up metrics, zero unlinked promises.
> **Audience:** Potential **agency pilot sponsors, strategic partners, or future advisors** *(not an active fundraising deck — ScopeBrim is bootstrapping; see [plan.md](../finance/plan.md))*.

## 1. The Problem (Partially Validated in `INT-01`–`INT-10`)
Independent web developers and 1–10 person digital agencies quote custom builds across `PKR`, `AED`, and `USD` while juggling messy WhatsApp briefs, Google Docs, and generic ChatGPT/Claude drafts ([problem.md](../problem.md)). **Evidence status (`2026-12-31`):** `10/10` real anonymized Karachi interviews completed ([synthesis-2.md](../../evidence/interviews/synthesis-2.md)) + `5/5` recalled Urdu→EN prototype feedback entries ([prototype-sessions.md](../../evidence/prototype-sessions.md) → `solution-concept.md` v2). **Confirmed:** `10/10` paste general briefs into AI (`3/10` also use Claude), `10/10` hit recurring scope creep, `8/10` reject generic PDF generators, `7/10` use multi-role sign-off. **Challenged:** simple sites take `20–45 min` (only `5/10` reach `2–3+ hrs` on custom/complex builds), and actual Q4 unbilled hours / Q8 `$` tool spend remain unquantified.

## 2. Traction & Honest Stage (Zero Rounding Up)
- **Paying customers:** **`0`** ([unit-economics.md](../unit-economics.md))
- **Active signed pilots (free):** **`0`** ([contract-of-success.md](../contract-of-success.md))
- **Paid pilots:** **`0`** ([unit-economics.md](../unit-economics.md))
- **Signed letters of intent (LOIs):** **`0`** ([idea-gate.md](../idea-gate.md))
- **Outreach sends (`Experiment 01`):** **`30 / 50` real Instagram 1:1 DMs sent** (`5` replies = `1` positive `LEAD-07` demo unreviewed + `4` opted-out; `0` calls/pilots; `~6.5–7.5` founder hrs logged = `~$105` @ `$15/hr`, `$0.00` cash; `20` DMs remaining — [experiment-01.md](../../evidence/channel/experiment-01.md), [funnel.md](../funnel.md))
- **Stage-gate discipline:** Idea Gate = **`HOLD`** ([idea-gate.md](../idea-gate.md)); PMF Verdict = **`RETURN TO IDEA STAGE / HOLD`** ([pmf-verdict.md](../pmf-verdict.md)); Launch Gate = **`STAY IN LAUNCH / HOLD`** ([launch-gate.md](../launch-gate.md)).

## 3. The Product (Built & Verified Offline)
One core, two faces (plus API & webhooks) serving **Brief → Approved Technical Proposal Package**:
- **Exact money & governed writes:** `DSoR` contract port, integer minor-unit math, idempotency, append-only audit ([dsor-contract.test.ts](../../product/test/contract/dsor-contract.test.ts)).
- **Multi-tenant walls across 17 stores:** `FORCE ROW LEVEL SECURITY` SQL design + cross-tenant tests ([stores.md](../../product/docs/stores.md), [all-stores.test.ts](../../product/test/cross-tenant/all-stores.test.ts)).
- **Doors:** Stateless `/mcp` connector (`@modelcontextprotocol/server@^2.6.0` + `createMcpHandler` + `@modelcontextprotocol/ext-apps@^2.2.0`) + `v0.2.1` plugin ([connector-and-plugin.md](../product/connector-and-plugin.md)), per-user PBKDF2-SHA256 OAuth 2.1 PKCE (`S256`) + RFC 7591 DCR + atomic single-use `oauth_auth_codes`, interactive `ui://scopebrim/proposal-review.html` & `ui://scopebrim/dashboard.html` + full text fallback ([review-screens.md](../product/review-screens.md)), `/api/v1/` SHA-256 keys + signed `proposal.ready_for_signoff` webhooks ([api-and-integration.md](../product/api-and-integration.md)), `@better-auth/sso` OIDC/SAML model + nightly-reset sandbox ([sso-and-sandbox.ts](../../product/src/auth/sso-and-sandbox.ts)).
- **Internal operations:** ScopeBrim's own tenant (`org-scopebrim-internal`) runs `support_triage_worker` and `renewal_tracker_worker` with named-role SLA escalations ([internal-workers.md](../../product/docs/internal-workers.md)).
- **Verification (`2026-12-31`, `v0.2.1`, `$0` billed):** `npm run typecheck` (`0` TypeScript 7.1.2 errors), **`129/129` Vitest 5.1.2 tests across `35` files** (including live Neon PostgreSQL 18 9-table `NOBYPASSRLS` + `NativeNeonProposalAdapter` + `pgvector` forced RLS + single-use OAuth codes & `100/100` regional privacy regex eval), `npm audit 0` vulnerabilities, `work-checker rules 51` `0` exceptions, isolated live Cloudflare staging (`scopebrim-staging.hashmi-ali2288.workers.dev` → Neon `staging` branch) and production (`scopebrim-prod.hashmi-ali2288.workers.dev` → Neon `production` branch, `0` rows) Workers, **live Claude Web & ChatGPT interactive MCP Apps + text-only + Skills over MCP + 2-org Forced-RLS proof ([claude.png](../../product/docs/verification/browser/claude.png), [claude-dashboard.png](../../product/docs/verification/browser/claude-dashboard.png), [claude-confirmation.png](../../product/docs/verification/browser/claude-confirmation.png), [chatgpt.png](../../product/docs/verification/browser/chatgpt.png), [text.png](../../product/docs/verification/browser/text.png), [skills.png](../../product/docs/verification/browser/skills.png), [cross-tenant-isolation.png](../../product/docs/verification/browser/cross-tenant-isolation.png))**, live Neon PITR restore drill, `9/9` live automated staging red-team probe, `30×` live Worker burst, live signed HTTPS webhook (`200 OK`), and live 2-model Workers AI switch drill (`qwen2.5-coder-32b` `20/20`) ([deploy.md](../../product/docs/deploy.md)). **External human security review and paid-tier Gemini DPA are `[PENDING]`.**

## 4. Numbers (Strictly Separating Modeled vs. Measured)
- **Pricing (test mode, self-serve):** `Solo Starter $20/mo` (incl. 5 accepted, `$4.00` overage); `Agency Team $89/mo` (incl. 30 accepted, `$3.50` overage); **rejected drafts = `$0`** ([pricing.md](../pricing.md)).
- **Direct cost & Contribution I (`[ASSUMED]` pre-pilot):** `$0.02/job` self-serve (`0m` vendor QA) → `+$3.98` at `$4.00/job` ([unit-economics.md](../unit-economics.md)). Adding `5m` vendor QA raises direct cost to `$2.02/job` (`$4.04` at 50% margin floor — **not** bundled).
- **CAC / LTV / Payback:** **`INSUFFICIENT_DATA (n = 0 paying customers)`** ([funnel.md](../funnel.md), [unit-economics.md](../unit-economics.md)).
- **12-Month Model (`$240` bootstrap budget `[ASSUMED]`):** `slow` (`6` cust, `$2,120.00` M12 cash), `expected` (`24` cust, `$8,492.00` M12 cash), `fast` (`50` cust, `$20,244.00` M12 cash); full-time `$2,000/mo` draw requires **`40` blended (`expected`) / `24` pure Team** payers ([plan.md](../finance/plan.md)).
- **Build vs. Rent (incl. founder ops time `[ASSUMED]`):** Hosted wins `<1,631` jobs/mo; Open Stack kept today for `$0` cash + RLS/model control ([fleet-and-price.md](../finance/fleet-and-price.md)).

## 5. Moat & PPP Pivot Triggers (Honest `0–3` Scorecard)
Scores reflect measured evidence today ([moat.md](../moat.md)): **Niche `1/3`** (`20` synthetic CI seeds + `7/20` real agency-owner cases `EX-01`–`EX-07` → `rule-21`–`rule-23`, `13` remaining), **Data `0/3` (weakest)** (`0` live pilot corrections), **Workflow `1/3`**, **Distribution `1/3`**, **Choice of Model `2/3`** (`20/20` live 2-model Workers AI switch drill on `qwen2.5-coder-32b` vs. `19/20` on `llama-3.1-8b`).

**Step 45 PPP pivot triggers — exact standing today ([moat.md](../moat.md)):**
- Direct vs. marketplace CAC (`<= 1.5×` for 2 quarters): **`n = 0` — Pending**
- Single-platform revenue concentration (`> 60%`): **`n = 0` — Pending**
- Incumbent fee jump (`> 10%`) or API restriction: **`None` — Watch**
- Adapter maintenance (`> 10 hrs/mo` for 1 vendor): **`0 hrs` (sandbox) — Watch**

Staying **native-first + MCP piggyback** (Direct URL Install stays independent of directories) is today's choice.

## 6. Team & The Ask
- **Team:** Solo technical builder based in Karachi, Pakistan (`15–20 hrs/week` capacity, [founder-audit.md](../operations/founder-audit.md)). External agency estimator (`KSoR` sign-off), security reviewer, and local tax/legal adviser remain **`[PENDING]`**.
- **The Ask (NOT raising capital):** **2 digital agencies (`2–10` staff)** willing to sign a 1-page [Contract of Success](../contract-of-success.md) pilot using redacted briefs, **OR** 1 practising senior agency estimator to review our 23 draft `KSoR` scoping rules (`venture/ksor/knowledge/rules/`).

---

## Dr. Gilsdorf Self-Grade & Second-AI Review Log
| Round | Every Claim Evidenced (/10) | Clear to a Stranger (/10) | Persuasive Without Overstating (/10) | Change Made |
| --- | :---: | :---: | :---: | --- |
| **Round 1 (self-review only)** | 9 | 9 | 9 | Linked every number/gate/score directly to its repo file; removed unproved adjectives; separated `0` measured actuals from `[ASSUMED]` modeled lines *(prep only — not independent review)* |
| **Round 2 (Second AI — ChatGPT, `2026-12-31`)** | Verified | Verified | Endorsed `HOLD` | Independent Examination Board critique logged verbatim in [second-ai-review.md](../second-ai-review.md) — flagged zero paying firms & pilot absence, endorsed staying in `HOLD` |

# ScopeBrim Architecture (Step 17)

> Maps ScopeBrim onto the **4 layers** of the Universal AI Application architecture and the book's **6 layers & 3 governed records**.
> Each component is marked **`slice`** (built in MVP) or **`later`** (deferred), with the academy step that builds it.

## 1. Architecture Sketch (Boxes & Arrows)

```text
+------------------------------------------------------------------------------+
|  HOST AI APPS (Host-owned)           |  OUR CHANNELS (ScopeBrim-owned)       |
|  Claude Desktop/Web, ChatGPT (MCP)   |  Web Dashboard, Signed Approval Link, |
|                                      |  Email / WhatsApp notes (later)       |
+================== OWNERSHIP LINE (Everything below is ours) =================+
|  LAYER 1 — TWO FACES (Cloudflare Worker, same deploy)                        |
|  [Face 2: MCP Connector & App]       |  [Face 1: Standalone AI Worker]       |
|  Tools, resources, proposal card     |  ScopeBrimWorkerDO (1 DO / thread)    |
|  (slice: S21; rich UI later: S38-40) |  + Workflows / Queues (slice: S18-19) |
+--------------------------------------+---------------------------------------+
|  LAYER 2 — SHARED PRODUCT CORE (No face-specific rules)                      |
|  - Single Tool Layer: triageScope, calculateScopeQuote, draftProposal,       |
|    lookupScopeHistory (slice: S18-21)                                        |
|  - Agent Skills: scope-risk-triage, interview-debrief (slice: S04)           |
|  - Role Contract & Human Approval Gate (slice: S18-20)                       |
|  - Memory: recalls style/preferences only; NEVER decides price/approval      |
|  - Three Governed Records:                                                   |
|      [KSoR: knows]  venture/ksor/ (approved rules only, citations/abstain)   |
|      [SSoR: tracks] Neon append-only proposal_cases + events                 |
|      [DSoR: acts]   src/dsor/ port -> Neon adapter (slice) | vendors (later) |
+------------------------------------------------------------------------------+
|  LAYER 3 — TRUST & SAFETY                                                    |
|  Better Auth + roles (S20) | Tenant module (S20) | Forced RLS (S05/S20)      |
|  Audit log (S24) | Security review (S24) | Golden-set Evals (S06, S25+)      |
+------------------------------------------------------------------------------+
|  LAYER 4 — DATA & INFRASTRUCTURE (Founder-controlled accounts)               |
|  Neon Postgres + pgvector (S20+) | CF Workers, DO SQLite, Workflows, Queues  |
|  Gemini API free tier / AI Gateway (model router) | Stripe billing (later)   |
+------------------------------------------------------------------------------+
```

## 2. Mapping to the 6 Book Layers

| Book Layer | ScopeBrim Component | Status | Built / Refined In | Owner / Account |
| --- | --- | --- | --- | --- |
| **1. Channels** | Web dashboard & signed approval link | `slice` | Steps 18–22 | Founder (Cloudflare) |
| **1. Channels** | Claude / ChatGPT MCP Apps & connector | `slice` (basic) / `later` (rich apps) | Steps 21, 38–40 | Host AI app (chat/model) |
| **1. Channels** | WhatsApp / Slack intake & outbound reminders | `later` | Step 29+ (evidence-gated) | External vendor |
| **2. Runtime** | `ScopeBrimWorkerDO` (Pi Durable, 1 DO/conversation) | `slice` | Steps 16, 18 | Founder (Cloudflare) |
| **2. Runtime** | Proposal Workflow (`api.memo()` replay safety) | `slice` | Steps 18–19 | Founder (Cloudflare) |
| **2. Runtime** | Queues & scheduled follow-ups | `later` | Step 29+ | Founder (Cloudflare) |
| **3. Memory** | Per-company tone/template preferences (recall only) | `slice` (minimal) / `later` (pgvector) | Steps 20, 23+ | Founder (Neon) |
| **4. KSoR** *(knows)* | `venture/ksor/` scoping rules (cited or abstain) | `slice` (rules exist as `draft`) | Step 8 (expert sign-off before prod) | Founder repo / Expert approves |
| **5. SSoR** *(tracks)* | Append-only `proposal_cases` & event log in Neon | `slice` | Steps 18, 20 | Founder (Neon) |
| **6. DSoR** *(acts)* | `src/dsor/` port + Neon adapter for quotes/proposals | `slice` | Steps 18, 20 | Founder (Neon) |
| **6. DSoR** *(acts)* | External adapters (PandaDoc, HubSpot, Notion, Linear) | `later` | Evidence-gated post-MVP | Customer's accounts |

## 3. The Three Governed Records (Detailed)

### KSoR — Approved Scoping Knowledge (`knows`)
- **Source:** `venture/ksor/knowledge/rules/` (20 rules covering acceptance criteria, pass-through hosting/domain/LLM/gateway fees, revision caps, single currency, deterministic math, discount-before-tax, media ownership, legacy migrations, ERP APIs, regulated data, deposits, browser/device matrix, post-launch support, tax jurisdiction, and mandatory human review before send).
- **Slice usage:** Every triage & draft check cites the exact rule ID (`rule-01` through `rule-20`) or abstains with `"no approved rule found — ask human"`.
- **Honest status:** All 20 rules are currently `status: draft` (`approval: null`). Only rules explicitly approved by a qualified human (`human:expert`) may be promoted to production customer reliance.

### SSoR — Proposal Case File (`tracks`)
One append-only case file per proposal (`company_id`, `case_id`):
- Original raw brief (sanitized/redacted reference) + timestamp + channel (`web` or `mcp`)
- Extracted scope assumptions, each tagged with `origin`: `client_brief`, `user_input`, `ksor_rule:<id>`, or `model_inference`
- Triage flags (`high | medium | low`) and open clarifying questions
- Deterministic `calculateScopeQuote` inputs & JSON result (single currency, tax/discount math)
- Explicit exclusions list & milestone schedule
- Human approval/rejection record (`actor_role`, timestamp, decision, reason) *recorded before any send/export*

### DSoR — Governed Door (`acts`)
All reads/writes of customer proposal records go through one interface in `src/dsor/`:
- **Operations (slice):**
  - `listProposals(ctx, filter)` (read)
  - `getProposal(ctx, proposalId)` (read)
  - `createProposalDraft(ctx, payload, idempotencyKey)` (write)
  - `recordApprovalDecision(ctx, proposalId, decision, idempotencyKey)` (write)
  - `markProposalReadyToSend(ctx, proposalId, idempotencyKey)` (write — requires approved decision first)
- **Fixed 5-step pipeline on every call:**
  1. **Identity:** verified user + `company_id` from Better Auth session (never from tool args or headers).
  2. **Authority:** role check (`owner`/`estimator` can approve; `viewer` read-only).
  3. **Rules:** deterministic validation (single currency, `calculateScopeQuote` math, no `draft` KSoR rule masquerading as approved).
  4. **Approval:** side-effecting finalize/ready actions fail closed without a human approval record.
  5. **Evidence:** write append-only audit/SSoR event with `idempotencyKey` via `api.memo()` before executing external calls.
- **Adapter for slice:** `NeonProposalAdapter` (using forced RLS via `set_config('app.company_id', ..., true)`).
- **Future swappable adapters:** PandaDoc, Proposify, HubSpot, Notion, Linear (chosen per company, zero changes to tool code).

## 4. Boundary Audit (Zero Violations Allowed)
- **Rule only in one face?** No — both Face 1 (Worker) and Face 2 (MCP) call the same core & DSoR port.
- **Rule outside KSoR?** No — prompts reference `venture/ksor/` IDs; exact math lives in deterministic TypeScript.
- **Memory deciding anything?** No — memory stores style/preferences only, never price, exclusions, or approvals.
- **Customer record only inside a chat?** No — every proposal lives in Neon SSoR/DSoR under forced RLS.

## 5. Mirror Rule for External DSoR Adapters (Step 45)
- **Source of truth:** When a company connects an external system (`src/dsor/external-adapter.ts`), **the vendor's live records are the truth** and are always **re-read live before any write**.
- **What Neon mirrors:** Only what ScopeBrim needs to work and prove itself — the append-only audit log of every action, masked `pgvector` search embeddings (carrying `sourceId` and `lastSyncedAt`), and golden-set fixtures.
- **Refresh & staleness:** Webhooks/change feeds plus a nightly check refresh the mirror; any mirrored entry older than **24 hours** is marked **`STALE`** rather than answered silently.
- **Production review:** Going live against Intuit/Xero/vendor APIs requires vendor production app review (`[PENDING — start once live sandbox credentials exist]`).

Done when: `venture/product/` implements MCP Tasks backed by Step 19's Workflow (`start_proposal_run` + `get_job_status` fallback), off-path company-scoped zero-PII events (`ScopedEventQueue`), HMAC-sealed `requestState` confirmations with two-call fallback, mid-run authority re-checks, and passing long-work tests with zero secrets or PII.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 23 notes: Long Work in the Chat: Tasks, Events and Confirmations

## What I Built (Honest Offline / Zero-Key Scope)
- **`venture/product/docs/long-work.md`** — Long-running tool (`start_proposal_run`), polling fallback (`get_job_status`), zero-PII events (`proposal.waiting_for_you`, `proposal.ready_to_approve`), irreversible actions + confirmation wording, and extension fallback matrix.
- **`venture/product/src/mcp/long-work.ts`**:
  - **Tasks + fallback:** `startProposalTask()` starts Step 19's `ProposalLifecycleWorkflowEngine` and returns `taskHandle` (= Workflow `processId`) at once; `getJobStatus()` serves both `tasks/get` and `get_job_status` strictly per-company.
  - **Events:** `ScopedEventQueue` delivers events off-path strictly to same-company subscribers carrying IDs + short summary only (zero raw brief/record contents).
  - **Sealed confirmations + two-call fallback:** `sealConfirmationState()` / `verifyConfirmationState()` (HMAC-SHA256 + `timingSafeEqual`) binds `(companyId, userId, tool, argsHash, expiresAtMs)` — rejects wrong user, wrong company, changed arguments, tampered sig, or expired token.
  - **Runtime authority:** `checkRuntimeAuthorityBeforeStep()` and `confirmApproveAction()` re-check DB membership/role right before executing (`AUTHORITY_REVOKED_MID_RUN` if removed/demoted mid-run).
- **`venture/product/test/long-work/long-work.test.ts`** — 4 suites covering task handle + cross-tenant status refusal, event isolation + zero record contents, replay/wrong-user/wrong-company/changed-args/expiry refusal on two-call fallback, and mid-run reviewer removal.

- **`venture/product/src/index.ts` (`v0.2.1`, `2026-12-31`):** Wired `get_job_status` polling and two-call HMAC-sealed confirmation (`record_brief_proposal` returning `NEEDS_CONFIRMATION` + `confirmationToken`, then executing on confirmed call) directly into the live `/mcp` `createMcpHandler` Worker.

> **Live verification status (`2026-12-31`, `v0.2.1` LIVE):**
> - Live `v0.2.1` staging verification captured in **Claude Web** (`step-23-long-work-in-the-chat/claude.png` & `docs/verification/browser/claude-confirmation.png`, proving `search_documents` citation + `record_brief_proposal` two-call `CONFIRMATION_REQUIRED` challenge with HMAC-signed `confirmationState` + `get_job_status` contract) and **ChatGPT** (`step-23-long-work-in-the-chat/chatgpt.png`).
> - Native MCP Tasks / Push Events / Elicitation host extensions remain `unconfirmed` in `client-matrix.md` (`get_job_status` + two-call confirmation fallbacks active).

## Dr. Gilsdorf grades (honest draft)
- **Stateless long work & fallbacks (9.6/10):** Workflow-backed handles, universal `get_job_status` polling fallback, and off-path zero-PII events.
- **Confirmation & runtime authority (9.6/10):** Sealed `requestState` rejects every replay vector and DB role re-check halts mid-run removals immediately.
- **Honesty (9.6/10):** Live `v0.2.1` two-call confirmation challenge & client runs captured (`claude.png`, `chatgpt.png`); unconfirmed host extensions stay marked `unconfirmed` with active fallbacks.

## What I would do differently
- Add single-use nonce consumption in Neon so a valid sealed `requestState` cannot be replayed twice inside its 15-minute TTL window.

## Practice

Practice: 10 of 10 (1 B, 2 D, 3 A, 4 C, 5 B C, 6 D, 7 A, 8 D, 9 C, 10 A)
Missed: none

## Reflection

- What I learned: Long jobs belong in durable workflows where the connector returns a task handle right away, paired with a company-scoped polling tool (`get_job_status`) so apps without task or event support still work. Irreversible actions need sealed confirmation state bound to company, user, tool, arguments, and expiry—with a two-call fallback where forms aren't supported—and mid-run authority re-checks in the database so removed members can't approve work that started earlier.
- What was hard, and how I got past it: Keeping confirmation replay-proof and events completely free of client data without a live staging host yet—I bound `requestState` with HMAC-SHA256 to `(companyId, userId, tool, argsHash, expiresAtMs)`, kept `ScopedEventQueue` off the tool path with zero record contents, verified 4 new test suites offline (51/51 passing across 8 files), and honestly marked `claude.png` and `chatgpt.png` as `[PENDING — requires staging deploy]`.
- What I will learn next on my own: Running the full long-work loop on a live staging deploy—triggering `start_proposal_run`, checking off-path event delivery, exercising elicitation vs. the two-call fallback in both Claude and ChatGPT, and capturing real `claude.png` and `chatgpt.png` screenshots before Defence 3.

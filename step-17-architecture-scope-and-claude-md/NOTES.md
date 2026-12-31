Done when: `venture/product/CLAUDE.md` (<120 lines), `docs/architecture.md` (4 layers + 6 book layers + KSoR/SSoR/DSoR), `spec.md` (≥8 failure cases), `docs/sessions/`, `venture/docs/scope.md` (with evidence rule + 1 refused feature logged), and `venture/docs/data-permission.md` are complete and checked with zero secrets or PII.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 17 notes: Architecture, Scope and CLAUDE.md

## Three Candidate Slices Weighed
1. **Risk-triage-only brief checker** (no deterministic pricing/proposal output): fast to build, leaves out the quote math and ready-to-send package a client actually pays for.
2. **Full agency clientflow suite** (CRM + proposals + e-sign + invoicing + follow-ups): huge surface area, duplicates PandaDoc/Bonsai, impossible to validate cleanly solo on `$0–$20/mo`.
3. **One Client Brief → Approved Technical Proposal Package** *(chosen)*: end-to-end outcome covering raw brief intake, KSoR-cited risk triage, deterministic single-currency quote (`calculateScopeQuote`), explicit exclusions, human approval (signed link or MCP App), immutable SSoR case file, and copy-ready message.

## What I Built
- **`venture/product/CLAUDE.md`** (<120 lines): first complete slice, one core / two faces, three governed records (`KSoR`/`SSoR`/`DSoR`), one-line architecture decision reasons, dependencies to avoid, trade-offs accepted, pinned target versions, commands, and "Never" list.
- **`venture/product/docs/architecture.md`**: boxes-and-arrows 4-layer Universal AI Application diagram, 6-book-layer table (`slice` vs `later` + step numbers), detailed `KSoR`/`SSoR`/`DSoR` contract (5-step pipeline, Neon adapter for slice, future vendor adapters), and 4-point boundary audit.
- **`venture/product/spec.md`**: one-page slice spec covering both conversations (*telling* and *asking*), tools, approvals, outputs, and **10 concrete failure cases** written before product code.
- **`venture/product/docs/sessions/template.md`** & **`log.md`**: session starter checklist and clean log.
- **`venture/docs/scope.md`**: MVP slice, **7 deferred tempting features**, written **evidence rule** (≥3 unprompted pilot requests + real workflow impact + budget/safety fit), and **1 feature refused** (*Automated WhatsApp/Email Follow-Up Sequences & Built-In E-Signatures*).
- **`venture/docs/data-permission.md`**: exact data inventory, exclusions (no end-client PII, no training), copy-paste permission request, and honest `[PENDING]` slot (`0` signed pilot permissions yet).
- **`venture/docs/decision-log.md`**: added Step 17 slice choice and refused-feature decision rows (`Who decided: Me`).

## Dr. Gilsdorf grades (honest draft)
- **Architecture clarity (9.5/10):** One core / two faces and `KSoR`/`SSoR`/`DSoR` boundaries are explicit and kept under 120 lines in `CLAUDE.md`.
- **Scope discipline (9.6/10):** 7 tempting features deferred, clear 3-part evidence rule, and 1 feature explicitly refused and logged.
- **Honesty & gaps (9.4/10):** All 20 KSoR rules explicitly flagged `status: draft` (pending external `human:expert` approval), and `data-permission.md` honestly records `0` pilot replies received yet.

## What I would do differently
- Get written redacted data permissions from the first 2–3 pilot interviewees immediately during Step 12 discovery so real brief testing is ready the moment Step 18 deploys.

## Practice

Practice: 11 of 11 (1 B, 2 D, 3 A, 4 A C, 5 B, 6 D, 7 C, 8 A, 9 D, 10 B, 11 D)
Missed: none

## Reflection

- What I learned: Keeping a 57-line `CLAUDE.md` and a written architecture boundary stops agentic technical debt across separate coding sessions—every action goes through the governed DSoR port (`KSoR` knows, `SSoR` tracks, `DSoR` acts), both faces share one core under my own accounts, and writing failure cases plus an evidence rule *before* coding protects one complete slice (Brief → Approved Technical Proposal Package) from creeping into half-built extras.
- What was hard, and how I got past it: Locking down scope and resisting follow-up automation or built-in e-signatures before evidence exists—I recorded 7 deferred features and explicitly refused that bundle in `scope.md` and `decision-log.md`, wrote 10 concrete failure cases in `spec.md`, and kept all 20 KSoR rules honestly marked `status: draft` with `0` signed data-permission replies in `data-permission.md`.
- What I will learn next on my own: Starting fresh coding sessions straight from `CLAUDE.md`, `architecture.md`, and `spec.md` when building the core slice, logging each session in `log.md`, and collecting written data permission before touching any real pilot client brief.

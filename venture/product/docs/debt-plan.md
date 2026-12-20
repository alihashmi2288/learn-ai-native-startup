# Technical Debt Plan — ScopeBrim (`venture/product/docs/debt-plan.md`)

> Triaged across **3 sprints**. Acceptable debt is written with reason, owner, and revisit date.

| ID | Triage | Sprint | Reason / Trigger | Owner | Revisit Date |
| --- | --- | --- | --- | --- | --- |
| **D-01** | **Fix now** | Sprint 1 *(Done)* | Small, high-signal auth-return bug (`as never` cast); fixed cleanly with regression test asserting `reason === "INVALID_SIGNATURE"`. | Me | Completed |
| **D-06** | **Fix now** | Sprint 1 *(Done)* | Blocking CI workflow stops new debt & cross-tenant regressions on every push/PR. | Me | Completed |
| **D-07** | **Fix now** | Sprint 1 *(Done)* | Add standing rule to `venture/product/CLAUDE.md` so future sessions never repeat `as never` casts. | Me | Completed |
| **D-02** | Fix in parallel | Sprint 2 | Add Neon consumed-nonce table for sealed `requestState` during live DB setup. | Me | `2027-01-15` |
| **D-03** | Fix in parallel | Sprint 2 | Upgrade `vitest` onto patched `4.1.x` / `5.x` when installing Step 18+ live runtime packages. | Me | `2027-01-15` |
| **D-04** | Fix in parallel | Sprint 3 | Wire Zod 4 HTTP edge schemas & Neon branch-tested migrations (per lesson 19.6) ahead of live traffic. | Me | `2027-02-01` |
| **D-05** | **Acceptable debt** | — | In-memory stores keep offline CI fast & `$0/mo` while pre-revenue (`0` real pilots); production uses Neon + DO adapters. *Urgent when:* first live pilot deploys. | Me | `2027-02-01` |

# Integration & Switching-Cost Audit — ScopeBrim (`venture/docs/integration-audit.md`)

> **Honest status (`2026-12-30`):** **`0` live paying customers** today — no customer has built live workflows on ScopeBrim yet.

## Planned Earned Switching Costs (Never Artificial Lock-In!)
| Layer | What Customers Build on ScopeBrim | Switching Cost Earned | Status |
| --- | --- | --- | --- |
| **Per-company skills & policy search** | Agency's own scoping defaults, deposit rules, & approved exclusions (`private, no-store`) | High (must rebuild rules elsewhere) | Offline built (`Step 39`) |
| **Proposal webhooks (`proposal.ready_for_signoff`)** | Agency Slack/ops automation triggered on signed events (`src/api/proposal-webhook.ts`) | Medium-High (must rewire downstream ops) | Offline built (`Step 45`) |
| **External DSoR adapter mirror** | Customer keeps books in their own system; ScopeBrim maintains audit + masked `pgvector` mirror | Honest earned loyalty (zero data hostage trap!) | Sandbox adapter built (`Step 45`) |
| **Human correction memory** | Single-company lessons trained strictly from that company's reviews (`Step 43`) | Compounds over time | Offline built (`n = 0` live) |

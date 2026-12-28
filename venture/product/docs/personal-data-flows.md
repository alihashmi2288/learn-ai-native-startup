# Personal Data Flows — ScopeBrim (`venture/product/docs/personal-data-flows.md`)

> Written as founder policy (`Who decided: Me`). **Note:** The privacy filter is a **measured defense-in-depth layer**, **never** anonymization or a compliance guarantee.

| # | Flow | Personal Data It Can Carry | Destination Needs It? | Action Chosen | Operating Point | One-Line Reason |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `triage_scope` (model call) | Client/contact names, phone, email, account numbers | No | **`mask`** | Broad (high recall) | Risk triage needs scope structure, not people's contact details |
| 2 | `proposal_draft` (model call) | Client contact names, project address, rates | No (company name/code restored in code) | **`mask_and_restore`** | Broad (high recall) | Code restores real client ref from DB without exposing PII to LLM |
| 3 | `ask_proposals` (typed read) | Aggregated totals only | No | **`pass`** (code-only, no LLM) | n/a | Pure `BigInt` DB aggregation; zero raw brief text sent to model |
| 4 | WhatsApp webhook intake | Sender phone, contact names, receipt details | Only linked `userId` in DB | **`mask_and_restore`** | Broad (high recall) | Prevents phone/account numbers from hitting model logs |
| 5 | Application & MCP logs | Accidental pasted text | No | **`mask`** (+ ID-only logging) | Broad | Logs store `(correlationId, companyId, tool, status)` only |
| 6 | AI Gateway telemetry | Prompt/response payloads | No | **`route`** (Paid tier for `customer-brief`) + **`mask`** | Broad | Never logs raw personal data on unpaid tiers |
| 7 | Golden eval sets (`golden/`) | Risk of pilot copy-paste | No | **`refuse`** (synthetic only) | Strict | Real customer data never enters Git or eval fixtures |
| 8 | SSoR case files & DSoR | Client brief summary & decisions | Yes (for authorized company) | **`route`** (forced-RLS Neon) | n/a | Customer's own governed record; erased via appended record on request |

## Placeholder Mapping Retention
- **Table:** `placeholder_mappings` (`company_id` tenant key, `FORCE ROW LEVEL SECURITY`).
- **Retention:** **`7 days`** (no longer than active draft/approval restoration requires); scheduled job runs daily to purge expired rows.
- **Deletion:** Added to `docs/stores.md` (Store #11) and covered by Step 30/31 cross-tenant + deletion tests.

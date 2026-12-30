# Internal AI Workers — Role Contracts (`venture/product/docs/internal-workers.md`)

> ScopeBrim runs its own operations as an **internal tenant** (`org-scopebrim-internal`) inside the same `WorkerControlPlane` and `AdminAuditLog` governance used for customers.
> Every limit below is **enforced in code** in `venture/product/src/operations/internal-workers.ts`.

## Internal Tenant Isolation Rule (Least Privilege)
- **Internal tenant ID:** `org-scopebrim-internal`
- **Hard wall:** Internal workers **MAY NOT** read any customer company's private proposal briefs, attachments, drafts, or client PII (`CROSS_TENANT_BLOCKED`).
- **Permitted cross-tenant metadata (read-only contract view only):** `companyId`, `planId`, `contractEndDate`, `acceptedCount`, `targetMet`, and `daysUntilRenewal`.

---

## Worker 1: `support_triage_worker` (v`1.0.0`)

- **Job:** Answer routine ScopeBrim setup, connector, pricing, and usage questions strictly from approved help documents; classify bug severity using `bug-triage.md`; escalate anything outside scope to the named role within SLA.
- **Process Automation Ladder:** Act alone on approved-doc lookups; escalate every judgment call, money decision `>$10`, and security risk.
- **Allowed Tools:**
  - `lookup_approved_help_doc` (read-only, `public` data class)
  - `classify_ticket_severity` (rule-based from `bug-triage.md`)
  - `queue_escalation` (creates durable escalation record + `AdminAuditLog` entry)
- **Allowed Data Classes:** `public`, `synthetic` (never `customer-brief` or `personal`).
- **May Do Alone:**
  - Reply with verified excerpts/links from approved help docs when a confident match exists (`matchedDocId`).
  - Route `SEV-2` / `SEV-3` tickets to backlog with impact notes.
- **Must Escalate (Never Guess or Auto-Execute):**
  | Trigger | Escalate To (Role) | Response SLA | Logged Reason Required |
  | --- | --- | --- | --- |
  | Security, cross-tenant leak, PII, draft-rule citation, auth/paid bypass (`SEV-0`) | `On-call Security / Founder` | **`15 min`** | Yes |
  | Billing outage, data loss, blocked core flow (`SEV-1`) | `Founder` | **`120 min` (2 hrs)** | Yes |
  | Refund or credit dispute **`> $10.00`** (or unusual dispute) | `Founder` | **`120 min` (2 hrs)** | Yes |
  | Unanswered / low-confidence question (no approved doc match) | `Founder` | **`1440 min` (1 business day)** | Yes |
- **Explicitly Forbidden:** Issuing refunds `>$10.00`, editing customer proposals, citing draft docs, reading customer `customer-brief` records.

---

## Worker 2: `renewal_tracker_worker` (v`1.0.0`)

- **Job:** Monitor upcoming Contract of Success renewal windows (`<= 30 days`), prepare renewal summaries and standard-price reminder drafts for on-track contracts, and escalate exceptions before any message goes out.
- **Process Automation Ladder:** Automate tracking and draft prep; keep a person at every price change, free extension, or missed-target decision.
- **Allowed Tools:**
  - `read_contract_metadata` (non-PII contract summary only — never proposal briefs!)
  - `draft_renewal_reminder` (template at standing `PLANS` pricing)
  - `queue_escalation` (creates durable escalation record + `AdminAuditLog` entry)
- **Allowed Data Classes:** `public`, `synthetic` (contract metadata only; never `customer-brief` or `personal`).
- **May Do Alone:**
  - Flag contracts renewing within 30 days.
  - Draft and stage standard renewal reminders for **on-track** contracts (`targetMet === true`, no price change, no discount/extension requested, no churn signal).
- **Must Escalate (Never Auto-Send):**
  | Trigger | Escalate To (Role) | Response SLA | Logged Reason Required |
  | --- | --- | --- | --- |
  | Contract of Success target missed (`targetMet === false`) | `Founder` | **`240 min` (4 hrs)** | Yes |
  | Price change, discount, or custom plan requested | `Founder` | **`240 min` (4 hrs)** | Yes |
  | Free extension requested | `Founder` | **`240 min` (4 hrs)** | Yes |
  | Churn risk / cancellation signal | `Founder` | **`240 min` (4 hrs)** | Yes |
- **Explicitly Forbidden:** Overriding plan pricing, granting free extensions, emailing modified terms without founder approval, reading customer `customer-brief` records.

---

## Escalation Delivery & Audit
- Every escalation record captures `escalationId`, `workerId`, `workerVersion`, `targetRole`, `slaMinutes`, `reason`, `severity`, `createdAt`, `dueAt`, and `status: "pending_human" | "resolved"`.
- Every escalation is appended to `AdminAuditLog` under tenant `org-scopebrim-internal` (append-only, owner-readable).
- During a **week away**, the founder's named backup (**`[PENDING assignment]`** — not yet staffed) maps to `On-call Security / Founder` and `Founder` (for `SEV-0`/`SEV-1`/unusual refunds `>$10.00`) so escalations never wait silently on an unreachable inbox.

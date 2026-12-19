# ScopeBrim MCP Tools Design (`venture/product/docs/mcp-tools.md`)

> Every tool below comes from the **single shared registry** (`src/tools/registry.ts`) — zero duplicate definitions between Face 1 (Durable Worker) and Face 2 (MCP Connector). **Zero tools accept `company_id` or `user_id` as input.**

## 1. Tools (Exposed Over Stateless `/mcp`)

| Tool Name | When to Use | When NOT to Use | Key Inputs (Tight Schema) | Hints | Role Needed | Actionable Errors |
| --- | --- | --- | --- | --- | --- | --- |
| `list_proposals` | User asks what proposals exist, are open, or need review | Asking for total math across quotes (`ask_proposals`) | `{}` (empty — tenant from OAuth) | `readOnlyHint: true` | `viewer` | `401`: Sign in via OAuth; `403`: Contact org owner |
| `get_proposal` | User asks for details of one specific proposal ID | Listing all proposals | `{ proposalId: string }` | `readOnlyHint: true` | `viewer` | `NOT_FOUND`: Check proposal ID via `list_proposals` |
| `triage_scope` | Checking a raw brief for risks/exclusions citing KSoR rules | Computing prices/totals | `{ brief: string, rules: KsorRuleRef[] }` | `readOnlyHint: true` | `viewer` | Abstains when no approved rule matches |
| `calculate_scope_quote` | Exact single-currency quote math (discount before tax) | Drafting narrative text | `{ currency: USD\|AED\|PKR, lineItems[], discountAmount?, taxRatePct? }` | `readOnlyHint: true` | `viewer` | `MIXED_CURRENCY` / `INVALID_DAYS` / `INVALID_TAX_RATE` + valid range |
| `record_brief_proposal` | Creating a draft proposal from a client brief or attachment | Read-only questions | `{ idempotencyKey, clientRef?, title?, rawBrief?, currency?, totalMinor?, proposalDate? }` | `destructiveHint: true` | `reviewer` / `owner` | `NEEDS_CLARIFICATION`: Lists exact missing fields |
| `request_approval` | Issuing a signed expiring approval link for a named reviewer | Reading status or approving directly | `{ proposalId, reviewerId, ttlSeconds? }` | `destructiveHint: true` | `reviewer` / `owner` | `NOT_FOUND`: Verify proposal ID exists for your company |
| `ask_proposals` *(typed read)* | Answering numeric questions from stored proposals in code | Free-form speculation or modifying data | `{ queryType: total_quoted_by_currency\|pending_approvals_count, currency?, period? }` | `readOnlyHint: true` | `viewer` (owner-only margin fields hidden) | `UNSUPPORTED_QUERY`: Use one of the listed `queryType` enums |

## 2. Resources (Tenant-Scoped)
- `scopebrim://company/rate-card` — company's approved default day rates & currency settings (read-only, scoped to caller's `companyId`).
- `scopebrim://company/proposals/{proposalId}` — structured proposal snapshot marked as **untrusted data**.

## 3. Prompt (User-Selected Menu Item)
- `prepare_proposal_package` — guides the host AI app through: `triage_scope` → `calculate_scope_quote` → `record_brief_proposal` → `request_approval` (never auto-sends).

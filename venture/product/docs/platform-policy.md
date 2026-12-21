# Platform Policy — ScopeBrim (`venture/product/docs/platform-policy.md`)

## 1. Data Classes & Allowed Models (Fallbacks Obey the Same Rule)
| Data Class | Description | Allowed Providers / Tiers | Forbidden |
| --- | --- | --- | --- |
| `public` | Marketing copy, generic templates | Gemini free tier, Workers AI open-weight, Paid APIs | — |
| `synthetic` | Made-up test briefs & golden sets | Gemini free tier, Workers AI open-weight, Paid APIs | — |
| `customer-brief` | Real client briefs (redacted of end-client PII) | **Paid Services / zero-training tiers only** (and Workers AI under CF terms) | **Gemini unpaid/free tier** |
| `personal` | Any PII / EEA-CH-UK regulated data | **Paid zero-training tiers only** after lawyer sign-off | **All free/unpaid tiers** |

## 2. Versioned Worker Role Contracts
| Worker ID | Job | Allowed Tools | Allowed Data Classes |
| --- | --- | --- | --- |
| `triage-worker` | Flag scope risks citing KSoR rules | `triage_scope`, `list_proposals`, `get_proposal` | `public`, `synthetic`, `customer-brief` |
| `proposal-worker` | Compute deterministic quotes & record drafts | `calculate_scope_quote`, `record_brief_proposal`, `get_proposal` | `public`, `synthetic`, `customer-brief` |
| `approval-coordinator` | Issue signed approval links & start Workflow | `request_approval`, `get_proposal` | `public`, `synthetic`, `customer-brief` |

## 3. Public API Scopes & Webhooks
- **Scopes:** `proposal:read` (`viewer`+), `proposal:draft` (`reviewer`+), `proposal:approve` (`reviewer`+).
- **Customer webhook events:** `proposal.ready_to_approve` (signed with HMAC-SHA256, IDs + short summary only — zero raw brief text).

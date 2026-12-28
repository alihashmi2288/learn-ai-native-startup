# Pricing & Plan Limits — ScopeBrim (`venture/docs/pricing.md`)

> Derived from Step 36's self-serve unit economics (`$0.02` direct cost/job; `$0.04` 50% floor / `$0.07` 70% floor). Done-for-you human QA is **not** bundled into these tiers (`$4.04` 50% floor at 5m QA requires `$15–$25+` pricing if ever added).

## Plan Comparison Considered
| Shape | Pros | Cons for ScopeBrim |
| --- | --- | --- |
| Per seat | Easy to predict | Penalizes 2–10 person agencies sharing occasional approvals (our Step 10 wedge!) |
| Per organization (flat) | Simple | Unlimited usage exposes margin if one agency runs 200 proposals/mo |
| Per use only | Aligned with accepted work | Lumpy monthly revenue; harder to budget |
| **Chosen: Monthly base + accepted-proposal band + per-accepted-result overage** | Predictable floor + fair scaling + zero penalty for team reviewers | Requires reliable metering + credits (built in `metered-billing.ts`) |

## Active Plans (Test Mode / Self-Serve)
| Plan | Monthly Base | Included Accepted Proposals | Overage per Accepted Proposal | What Happens at Limit |
| --- | --- | --- | --- | --- |
| **Unpaid / Read-Only** | `$0` | `0` | — | Existing proposals remain readable; **no new work starts** (returns URL-mode payment link outside chat) |
| **Solo Starter** | `$20/mo` | `5` accepted | `$4.00` each | Continues seamlessly via metered overage (rejected drafts = `$0`) |
| **Agency Team** | `$89/mo` | `30` accepted | `$3.50` each | Unlimited team reviewers (no per-seat bloat!); overage metered per accepted result |

## Included-Unit Cross-Check Against Step 36 Gross-Margin Floor
- `solo_starter`: `$20 / 5 =` **`$4.00/accepted proposal`** (self-serve margin strong at `$0.02` modeled direct cost).
- `agency_team`: `$89 / 30 =` **`$2.97/accepted proposal`** — must be **re-validated against Step 36's gross-margin floor (`cost / (1 - target_margin)`)** once real human QA minutes (if any) and Paid-tier Gemini spend are measured.

## All-Channel Server-Side Paid Gating (Q2/Q3)
- `BillingLedger.checkPaidAccess()` is the single server-side gate designed to guard **every channel**: web app, `/mcp`, `/api/v1/`, WhatsApp webhook, and hidden `submit_proposal_review` tool.
- Unpaid workspaces stay read-only (`isReadOnly: true`). Blocked calls return standard MCP **URL-mode elicitation** pointing to ScopeBrim's external payment page — **zero card details ever pass through chat, AI models, or ScopeBrim's DB**.
- All money fields in `venture/product/src/billing/metered-billing.ts` use **exact integer minor units (cents)**.

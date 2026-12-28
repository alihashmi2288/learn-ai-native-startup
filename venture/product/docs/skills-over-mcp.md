# Skills over MCP Plan — ScopeBrim (`venture/product/docs/skills-over-mcp.md`)

> Standard MCP extension design (no client-specific APIs). Live AI-app support varies while the extension rolls out — tracked in `docs/client-matrix.md`, with Step 40 plugin packaging as the fallback where unsupported.

## 1. What Goes Where (Shared vs. Per-Company vs. Server-Only)

| Layer | Examples in ScopeBrim | Who Approves | Cache Header |
| --- | --- | --- | --- |
| **Shared skill** (served to all allowed callers) | `scope-risk-triage` (how ScopeBrim checks missing acceptance criteria, revisions, exclusions; linked to `ksorRuleVersion`) | Qualified expert / human owner (never AI) | **`private, no-store`** on authenticated `/mcp` calls (`public, max-age=300` only if served from a separate unauthenticated public endpoint) |
| **Per-company skill** (one tenant only) | Agency's own scoping defaults: preferred currency, min deposit %, included revision cap, approval limit, custom exclusions | That company's **`owner` (admin)** | **`private, no-store`** always (NEVER public/shared cache!) |
| **Server-side only** (never shipped as skill text) | `calculateDeterministicQuote`, `DSoR` write checks, HMAC approval tokens, `BillingLedger.checkPaidAccess()` | Code + CI tests | N/A |

## 2. Governance & Connection Control
- **Drafts never served:** Every new skill version starts as `status: "draft"`. Only explicitly approved versions are listed or served.
- **Audit trail:** Every approval writes an append-only entry to `AdminAuditLog` (`who`, `company`, `skillId`, `version`, `when`).
- **Admin connection allowlist:** Each company's owner configures allowed roles/user IDs — enforced on every sign-in and re-checked on every MCP call (removed Better Auth members lose access immediately).

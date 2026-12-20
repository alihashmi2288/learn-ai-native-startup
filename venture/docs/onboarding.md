# Pilot Onboarding & Structured Feedback Intake — ScopeBrim

## 1. New Pilot Company Checklist
1. **Invitation & Role Setup:** Owner creates org via Better Auth and invites team (`reviewer`, `viewer`).
2. **Written Data Permission:** Confirm redacted copy in `venture/docs/data-permission.md` (free-tier = **synthetic/non-confidential briefs only**; Paid Services before EEA/CH/UK users).
3. **Contract of Success:** Agree one-page template (`venture/docs/contract-of-success.md`) with named sponsor **by role**.
4. **Import Existing History (Through DSoR Only):** Validate and import prior proposal CSV/JSON via `src/import/proposal-import.ts` (never hand-edit SQL in Neon!).
5. **First Complete Job:** Submit 1 brief → review triage + deterministic quote + exclusions → approve via signed link or Step 22 MCP App screen.
6. **Optional MCP Connector:** Connect `/mcp` in Claude or ChatGPT via OAuth (only after staging/prod deploy).

## 2. Structured Feedback Intake Schema (Stored in Production — Zero PII in Git)

| Field | Example | Rule |
| --- | --- | --- |
| `company_id` | `company-a` | Anonymized tenant ID only |
| `kind` | `bug \| request \| praise \| confusion` | Fixed enum |
| `correlation_id` | `corr-...` | Links feedback directly to exact job trace & usage row |
| `summary` | `"Tax field unclear on AED quote"` | Short description, **no names, emails, or client briefs** |

*Rule:* Founder reads each week's feedback **before** the AI summarizes it, routes any out-of-slice feature request through the `venture/docs/scope.md` **evidence rule** (never promising it early), and logs **Hear → Change → Measure** cycles in `venture/evidence/pilots/iteration-log.md`.

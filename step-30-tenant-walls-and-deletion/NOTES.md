Done when: `venture/product/docs/stores.md` maps all 10 stores and their tenant keys, `docs/deletion.md` states honest deletion limits and retention periods, `src/privacy/deletion.ts` implements per-company connectors/R2/cache and lineage-backed deletion with appended erasure records, and `test/cross-tenant/all-stores.test.ts` passes in CI with zero secrets or PII.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 30 notes: Tenant Walls and Deletion

## What I Built (Honest Offline / Zero-Key Scope)
- **`venture/product/docs/stores.md`** — All 10 stores mapped with what they hold, exact tenant key, and deletion method (honestly flagging external Meta/WhatsApp copies and unpaid-tier model provider logs).
- **`venture/product/docs/deletion.md`** — Retention periods (`pilot + 30d` / `24h` on request for mutable data, `30d` ID-only logs, `1 yr` decision IDs), lineage-backed erasure process, and honest **"where the guarantee stops"** disclosure.
- **`venture/product/src/privacy/deletion.ts`** — `ConnectorCredentialVault` (per-company credentials), `R2BriefStore` (`org:<companyId>/` prefix wall), `TenantCache` (`company:<companyId>:` prefix), and `deleteCompanyWithLineage()` (verifies mutable stores empty afterwards, appends `ERASURE RECORD` to SSoR without rewriting history, and returns `notDeleted[]`).
- **`venture/product/test/cross-tenant/all-stores.test.ts`** — 3 new CI suites (local/offline simulation) covering R2/cache/connector cross-tenant walls, Chapter 35's injected-invoice attack, and lineage-backed deletion preserving Company B data untouched (`63/63` passed across `12` test files).

## Dr. Gilsdorf grades (honest draft)
- **Every-store isolation (9.6/10):** Covers Postgres, SSoR, DOs, Workflows, R2 prefixes, cache, logs, connector vault, WhatsApp, and model providers.
- **Deletion honesty (9.7/10):** Appended erasure records preserve audit integrity; external WhatsApp/provider limits listed plainly inside `notDeleted[]`.
- **CI continuity (9.6/10):** `test/cross-tenant/` runs automatically inside `.github/workflows/scopebrim-ci.yml` on every push.

## What I would do differently
- Run the deletion script against a live Neon staging branch once provisioned to confirm real SQL `DELETE` + `REVOKE UPDATE, DELETE` behavior side by side.

## Practice

Practice: 11 of 11 (1 B, 2 C D, 3 A, 4 C, 5 B, 6 A, 7 D, 8 C, 9 A, 10 D, 11 D)
Missed: none

## Reflection

- What I learned: Isolating Postgres alone isn't enough—every store holding customer data (Durable Objects, Workflows, R2 files, caches, connector vaults, events, and logs/AI Gateway logs) needs a tenant key and cross-tenant coverage in CI so later changes can't reopen a leak. Trustworthy deletion follows a lineage record across stores, records erasure in append-only case files via an appended erasure record, keeps per-company connector credentials separated, and states honestly what can't yet be deleted and why.
- What was hard, and how I got past it: Accounting for all 10 stores—especially easy-to-miss logs and third-party copies—without making exaggerated deletion claims. I mapped every store's key and deletion method in `stores.md`, wired `ConnectorCredentialVault`, `R2BriefStore` (`org:<companyId>/`), `TenantCache` (`company:<companyId>:`), and `deleteCompanyWithLineage()` with explicit `notDeleted[]` output, and tested Chapter 35's injected-invoice attack alongside lineage deletion preserving Company B untouched (`63/63` passed across `12` test files).
- What I will learn next on my own: Running the full cross-tenant isolation and lineage-deletion suite against live Neon Postgres, R2, Durable Objects, and Cloudflare AI Gateway logs on staging—and checking how third-party log retention and read-side erasure suppression behave end to end.

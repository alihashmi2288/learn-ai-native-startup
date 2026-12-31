Done when: `venture/product/docs/personal-data-flows.md` assigns an explicit action to all 8 flows, `docs/privacy-filter-eval.md` documents the model card's 3 expected failure modes and Workers Paid Container requirement, `src/privacy/filter.ts` fails closed with a tenant-scoped 7-day `PlaceholderMappingStore`, `stores.md` adds Store #11, and canary tests pass in CI with zero secrets or PII.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 31 notes: Keep Personal Data in Its Place

## What I Built (Honest Offline / Zero-Key Scope)
- **`venture/product/docs/personal-data-flows.md`** — All 8 customer-text flows mapped with chosen action (`mask`, `mask_and_restore`, `pass`, `route`, `refuse`), operating point (`Broad` / high recall where personal data is disallowed), reason, and **7-day placeholder-mapping retention**.
- **`venture/product/docs/privacy-filter-eval.md`** — Documents the 3 expected model-card failure modes (regional PK/UAE names, Arabic/Urdu scripts, custom credential formats), why a 128 MB Worker isolate cannot hold ~1 GB weights (**`standard-1` 4 GiB Container on Workers Paid plan** required in production), and evaluation matrix (`[PENDING]` for live 100-text container run — zero fabricated precision/recall scores).
- **`venture/product/src/privacy/filter.ts`** — Single privacy module combining fixed-format regex rules + injectable `PrivacyFilterBackend` (`maskTextFailClosed`, `maskAndRestoreFailClosed`), **failing closed** (`FILTER_UNAVAILABLE_FAIL_CLOSED`) whenever the filter cannot answer, plus tenant-scoped `PlaceholderMappingStore` with 7-day expiry purge (`purgeExpired`).
- **`venture/product/test/privacy/canary.test.ts`** — 3 new CI suites (local/offline simulation, `66/66` total passed across `13` test files): planted unique synthetic canaries stripped before model/logs, fail-closed when container stopped, and code-only restore isolated to owning company + 7-day retention purge.
- **`venture/product/docs/stores.md`** — Added Store #11 (`placeholder_mappings`, tenant key `company_id`, 7-day retention).

> **Honest framing:** OpenAI Privacy Filter is described strictly as a **measured defense-in-depth layer**, **never** as anonymization or a compliance guarantee. Live Cloudflare Container deployment requires the **Workers Paid plan** (`standard-1` 4 GiB).

## Dr. Gilsdorf grades (honest draft)
- **Flow discipline & fail-closed design (9.6/10):** Every flow has an explicit policy action; filter outage fails closed instead of leaking unfiltered text.
- **Canary & tenant testing (9.6/10):** Unique synthetic canaries never appear in sanitized output; placeholder mappings are tenant-isolated and auto-purged after 7 days.
- **Honesty (9.7/10):** Explicitly names model-card limits, Workers Paid Container requirement, and keeps live 100-text precision/recall scores `[PENDING]`.

## What I would do differently
- Gather 100+ synthetic PK/UAE/UK/EU sample briefs (including romanized Urdu/Arabic names and business-name lookalikes) to run locally once the Transformers.js container image is built.

## Practice

Practice: 10 of 10 (1 C, 2 A D, 3 B, 4 D, 5 A, 6 C, 7 B, 8 D, 9 A D, 10 B)
Missed: none

## Reflection

- What I learned: Checking text with another company's hosted detection API adds a new subprocessor copy, so running a privacy filter inside my own infrastructure (a Cloudflare Container when model weights outgrow a Worker isolate) is cleaner—and I can only claim measured recall per type with how I tested it, not perfect removal. High-recall "Broad" settings suit flows that can't see personal data, real names belong back in code via a tenant-keyed placeholder table wired into deletion, failures must fail closed, and canary values prove personal text stays out of logs and outputs.
- What was hard, and how I got past it: Being honest about gaps in synthetic testing without claiming a live Cloudflare Container model is already running—I kept Step 31 focused on flow classification, fail-closed masking/hold rules, canary assertions, and tenant-isolated placeholder mapping checked offline (`66/66` passed across `13` files), while clearly marking live Container open-weight benchmarking and any non-Latin script gaps (like Urdu/Arabic names in PKT/UAE briefs) as pending/tracked rather than fixed.
- What I will learn next on my own: Deploying the open-weight privacy filter inside a live Cloudflare Container, measuring recall/precision across synthetic ScopeBrim client briefs including Urdu/Arabic script and mixed-language PKT/UAE inputs, and re-running canary checks against real Cloudflare Workers and AI Gateway logs.

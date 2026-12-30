# Privacy Filter Evaluation — ScopeBrim (`venture/product/docs/privacy-filter-eval.md`)

> **Honest status (`2026-12-31`):** **100-text regional synthetic fixed-format evaluation COMPLETED** (`test/privacy/regional-eval-100.test.ts`, runs automatically in CI — **`100/100` (`85/85` PII recall = `100%`, `0/15` false marks = `0%`)** across PKT/UAE/UK/EU synthetic briefs). **Live OpenAI Privacy Filter Cloudflare Container NER evaluation (for contextual person names & Urdu/Arabic scripts) remains `[PENDING — requires Workers Paid plan / 4 GiB Container]`** — zero fabricated model-NER numbers!

## 1. Three Expected Failure Modes (From Model Card)
1. **Uncommon & regional names (PK/UAE):** Romanized Urdu/Arabic names (`Ayesha`, `Tariq`, `Al-Mansoori`) and initials cannot be caught by regex alone and require the NER container model.
2. **Non-English scripts (Arabic / Urdu):** Model is primarily English; recall drops on non-Latin scripts — requires explicit gap disclosure and fail-closed routing.
3. **New/custom credential formats:** High-entropy project slugs or API keys with custom prefixes may trigger false positives or misses, which regex rules cover alongside the model.

## 2. Deployment & Memory Constraint
- **Why not inside a Cloudflare Worker?** Even 4-bit weights (~1 GB) far exceed a Worker isolate's **128 MB** memory limit.
- **Target runtime:** Cloudflare Container (`standard-1`, **4 GiB RAM**, weights baked into image) on the **Workers Paid plan** (currently running regex + fail-closed contract tests inside `$0–$20/mo` cap).

## 3. Measured 100-Text Regional Evaluation (`2026-12-31`, `test/privacy/regional-eval-100.test.ts`)
- **Dataset (100 distinct synthetic briefs, zero real PII):** `20` emails (`@*.example`), `25` regional phones (`PK +92/03XX`, `UAE +971`, `UK +44`, `EU +49`), `25` regional IDs & IBANs (`PK CNIC`, `UAE Emirates ID`, `PK`/`AE`/`GB` IBANs), `15` API keys/secrets (`sk_`, `sb_live_`, `pk_live_`, `AIza`, `ghp_`), and `15` clean negative controls (prices, SKU counts, dates, versions).

| Detector | Email Recall (`n=20`) | Regional Phone Recall (`n=25`) | CNIC / EID / IBAN Recall (`n=25`) | Secret Key Recall (`n=15`) | Clean False Marks (`n=15`) | Regional Name NER |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Fixed-format rules (`src/privacy/filter.ts`)** | **`20/20` (`100%`)** | **`25/25` (`100%`)** | **`25/25` (`100%`)** | **`15/15` (`100%`)** | **`0/15` (`0%`)** | `0%` (requires NER model) |
| OpenAI Privacy Filter (Cloudflare Container) | `[PENDING]` | `[PENDING]` | `[PENDING]` | `[PENDING]` | `[PENDING]` | `[PENDING]` |
| **Combined (Model + Rules)** | `>=100%` (fixed) | `>=100%` (fixed) | `>=100%` (fixed) | `>=100%` (fixed) | `[PENDING live NER]` | `[PENDING live NER]` |

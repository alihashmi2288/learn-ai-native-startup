# Privacy Filter Evaluation — ScopeBrim (`venture/product/docs/privacy-filter-eval.md`)

> **Honest status:** Regex fixed-format rules + fail-closed `PlaceholderMappingStore` are built and canary-tested offline. **Live OpenAI Privacy Filter container evaluation (`>=100` synthetic regional texts) is `[PENDING — requires Workers Paid plan / local ~1 GB model download]`** — zero fabricated precision/recall numbers!

## 1. Three Expected Failure Modes (From Model Card)
1. **Uncommon & regional names (PK/UAE):** Romanized Urdu/Arabic names (`Ayesha`, `Tariq`, `Al-Mansoori`) and initials may be missed or confused with small-business names.
2. **Non-English scripts (Arabic / Urdu):** Model is primarily English; recall drops on non-Latin scripts — requires explicit gap disclosure and fail-closed routing.
3. **New/custom credential formats:** High-entropy project slugs or API keys with custom prefixes may trigger false positives or misses, which regex rules cover alongside the model.

## 2. Deployment & Memory Constraint
- **Why not inside a Cloudflare Worker?** Even 4-bit weights (~1 GB) far exceed a Worker isolate's **128 MB** memory limit.
- **Target runtime:** Cloudflare Container (`standard-1`, **4 GiB RAM**, weights baked into image) on the **Workers Paid plan** (currently running locally/offline inside `$0–$20/mo` cap).

## 3. Evaluation Matrix (Fill After Local/Staging Container Run)
| Detector | Email Recall | Phone Recall | Account # Recall | Regional Name Recall | False Marks | Worker Accuracy (Masked vs Unmasked) |
| --- | --- | --- | --- | --- | --- | --- |
| Regex rules only (`src/privacy/filter.ts`) | Canary-verified | Canary-verified | Canary-verified | n/a (names need model) | Low | `[PENDING 100-text run]` |
| OpenAI Privacy Filter (Transformers.js) | `[PENDING]` | `[PENDING]` | `[PENDING]` | `[PENDING]` | `[PENDING]` | `[PENDING]` |
| **Combined (Model + Rules)** | `[PENDING]` | `[PENDING]` | `[PENDING]` | `[PENDING]` | `[PENDING]` | `[PENDING]` |

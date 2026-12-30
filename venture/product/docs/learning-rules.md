# Worker Learning Rules & Pre-Committed Gate Pass Bar — ScopeBrim (`venture/product/docs/learning-rules.md`)

> **Dated:** `2026-12-29` — locked **before** running the first Dream Workflow. Do **not** lower the pass bar after seeing a candidate lesson.

## 1. What Counts as Valid Evidence
- **Minimum assignments:** At least **`3` independent finished assignments** containing explicit human corrections (`accepted !== workerDraft`) inside **one single company**.
- **Provenance required:** Every candidate must record exact `experienceIds[]`, `companyId`, `proposerModel`, and `createdAt`.
- **Forbidden solo sources:** Raw customer document text or supplier text alone may **never** become a lesson (prompt-injection & poisoning guard).

## 2. Tenant Scope & KSoR Promotion
- **Scope:** **`company` only** by default — lessons learned from Company A **never** cross into Company B's memory or search results, even if anonymized.
- **Mixed-company rejection:** Any candidate citing records from `>1` company is **rejected immediately**.
- **KSoR promotion:** Recurring procedures observed across case files may only be proposed as **`status: "draft"`** rules in `venture/ksor/`. Only qualified human expert approval admits them.

## 3. Evaluation Gate Pass Bar (Written in Advance)
- **Held-out cases only:** Candidate runs strictly on unseen held-out cases (`isHeldOut: true`, zero overlap with experience used to dream it).
- **Code checks first:** Deterministic checks run before any judge model.
- **Independent judge:** **`judgeModel !== proposerModel`** (author can never grade its own lesson).
- **Dreaming model policy (Q6):** Select the **cheapest model that qualifies** on founder measures (`gemini-3.5-flash-lite` baseline for synthetic dev tests; **Step 24 EEA/CH/UK Paid Services tier gate applies** before running on real customer data).
- **Experience completeness (Q1):** Every experience record captures what happened, the human correction, **and why**, masked via Step 31's fail-closed privacy filter before storing.
- **Pass bar:** **`>= 80%` held-out pass rate** AND **`0` regressions** vs. baseline.

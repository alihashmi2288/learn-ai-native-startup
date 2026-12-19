---
id: rule-05
title: "Never mix currencies in one quote"
status: draft
owner: human:founder
audience: scopepilot-worker
version: 1
approval: null
---

# Never mix currencies in one quote

## Rule
Every quote uses exactly one billing currency (USD, AED, or PKR); refuse to sum mixed currencies silently.

## Anonymized Example
Brief with AED design + USD build triggers CURRENCY_MISMATCH refusal.

## Source
venture/toolkit/calculate-scope-quote/SPEC.md (Rule 4)

> **Governance note:** Left as `status: draft` — AI never records an approval. Verify source and approve as `human:founder` (noting "AI expert, verified against [source]") or upgrade to `human:expert` when a qualified senior agency estimator joins.

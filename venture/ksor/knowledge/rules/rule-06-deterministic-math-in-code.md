---
id: rule-06
title: "Compute all money math in code"
status: draft
owner: human:founder
audience: scopepilot-worker
version: 1
approval: null
---

# Compute all money math in code

## Rule
Subtotal, discount, tax, and total must come from calculateScopeQuote code, never freehand LLM arithmetic.

## Anonymized Example
1000 subtotal - 100 discount = 900 taxable; +10% tax = 990 total.

## Source
venture/toolkit/calculate-scope-quote/SPEC.md

> **Governance note:** Left as `status: draft` — AI never records an approval. Verify source and approve as `human:founder` (noting "AI expert, verified against [source]") or upgrade to `human:expert` when a qualified senior agency estimator joins.

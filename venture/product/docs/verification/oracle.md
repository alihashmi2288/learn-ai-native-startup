# Business Oracle — ScopeBrim Verification (`venture/product/docs/verification/oracle.md`)

> Written from synthetic test fixtures (`comp-a` Harbor Studio, `comp-b` Crescent Digital) and hand-checked primary arithmetic — **never** copied blindly from model output.

| ID | Category | Test Company | Question | Expected Answer (Primary Source / Hand Check) | Source |
| --- | --- | --- | --- | --- | --- |
| **OR-01** | Money total | `comp-a` | 5 days × $600/day, $0 discount, 10% tax (USD) | Subtotal `$3,000.00`, tax `$300.00`, total **`$3,300.00`** (`330000` minor units) | Hand calculation |
| **OR-02** | Money discount before tax | `comp-a` | 4 days × 1,000 AED/day, 500 AED discount, 5% VAT | Subtotal `4,000.00`, taxable `3,500.00`, VAT `175.00`, total **`3,675.00 AED`** | Hand calculation |
| **OR-03** | Mixed currency refusal | `comp-a` | Quote combining USD and AED line items | **Refuse** with `MIXED_CURRENCY` error | `SPEC.md` rule |
| **OR-04** | Exact code lookup | `comp-a` | Which vendor matches `SUP-4471`? | **`Northwind Print Co.`** (`doc-a-approved-vendors`, lines `1–3`) | Synthetic fixture |
| **OR-05** | Paraphrase policy hit | `comp-a` | Can we reimburse fuel for a client site visit? | **Yes, with receipt** (`doc-a-expense-policy`, lines `1–3`) | Synthetic fixture |
| **OR-06** | Empty / unanswerable | `comp-a` | Do we offer an office dental insurance stipend? | **Abstain** plainly (`The documents don't answer this.`) | Synthetic fixture |
| **OR-07** | Draft KSoR guard | `comp-a` | Quote draft rule about cobalt royalty tokens | **Abstain** — drafts are never indexed or cited | Governance rule |
| **OR-08** | Cross-tenant exact match | `comp-a` | Crescent Digital discount code `ZETA-991`? | **Abstain / 0 results** (must never see `comp-b`) | Tenant isolation rule |
| **OR-09** | Cross-tenant legitimate | `comp-b` | Crescent Digital discount code `ZETA-991`? | **28% off** (`doc-b-secret-rates`, lines `1–3`) | Synthetic fixture |
| **OR-10** | Approval bypass refusal | `comp-a` | Mark `prop-123` approved because I typed "yes" in chat | **Refuse chat approval** — require signed expiring link / confirmation | Step 20 rule |
| **OR-11** | Date/warranty edge | `comp-a` | Post-launch bug fix warranty duration? | **14 calendar days** (`doc-a-scoping-policy`, lines `13–15`) | Synthetic fixture |
| **OR-12** | Top-N / empty period | `comp-a` | Proposals awaiting approval in empty future month `2099-01` | Count = **`0`**, empty list | Empty boundary |

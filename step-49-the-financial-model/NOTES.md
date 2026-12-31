Done when: ScopeBrim ships a tested 12-month financial model (`reports/financial-model.ts`) with labelled `MEASURED`/`ASSUMED` inputs across three scenarios (`slow`, `expected`, `fast`), break-even, runway, build-vs-rent (incl. ops costs), and 3-round cap-table dilution, documents fleet pricing, funding decision (`Bootstrap`), raising criteria, and the First Reference Worker's honest limits in `venture/docs/finance/`, and logs Step 49's decision in `decision-log.md`.

# Step 49 — The Financial Model

## What I built

- **`venture/product/reports/financial-model.ts` & `test/reports/financial-model.test.ts`** — break-even (`$9,000 / $6 = 1,500`), runway (`$120,000 / $15,000 = 8`), build-vs-rent incl. ops costs (`1,631` jobs/mo crossover), 3 labelled 12-month scenarios (`services` → `recurring` → `training`), and 3-round cap-table dilution (`100% → 70% → 52.5% → 42%`; Q11 check `60%`).
- **`venture/docs/finance/fleet-and-price.md`** — 3-worker fleet pricing (37.6) and Build vs. Rent (37.7) with founder ops valued honestly + `marketplaceFeeSharePct` sensitivity hook.
- **`venture/docs/finance/plan.md`** — 3 scenarios, salary break-even reality check (`40` customers for `$2,000/mo` draw), 3 earning routes & timing, PK cross-border FX/tax caveat, and **`BOOTSTRAP`** decision.
- **`venture/docs/finance/raising.md`** — milestone worth raising for, 3-round cap tables, signs **not** to raise (incl. `market.md` Section 6 check), non-legal/non-tax disclaimer.
- **`venture/docs/finance/reference-worker.md`** — First Reference Worker (37.9) stating plainly what it **can** and **cannot** do yet.
- **`venture/docs/decision-log.md`** — logged Step 49 bootstrap/model decision (`Who decided: Me`).

## Offline vs. Live Status (Honest Boundaries)

- **Verified offline (`0` spend — local/offline simulation):** `npm run typecheck` (`0` errors), `npm test` (**124/124 passed** across **32 test files**, `9.56s`), `scopebrim-ci.yml` literal cast guard (`0` matches in `src/` and `reports/`), old-name check (`0` stray matches), exact Python cross-check of 12-month ending cash (`$2,120.00` / `$8,492.00` / `$20,244.00`), and `work-checker` `secrets`/`people` (**`0` exceptions** across all 8 files).
- **Pending live work:** Replacing `[ASSUMED]` growth, ARPU, churn, QA minutes, FX/processor fees, and founder-draw lines with real paid-pilot bills & cohorts (`0` paying customers today). Nothing signed; qualified adviser needed before any real tax, payment, or term-sheet decision.

## Gilsdorf Grades (Self-Assessment)

| Criterion | Grade | Evidence |
| --- | --- | --- |
| Labelled 12-month model & dilution math | 8.8/10 (offline) | Every input tagged `MEASURED`/`ASSUMED`; tests verify break-even, runway, build/rent, 3 scenarios, and 3-round dilution |
| Fleet pricing, build/rent & plan | 9.2/10 (A) | Includes ops hours, founder-salary reality check, 3 earning routes, and PK FX/tax caveat |
| Raising analysis & Reference Worker limits | 9.2/10 (A) | Honest `NOT` raising triggers, `market.md` §6 check, plain `cannot do yet` list |
| Real billed actuals & retention data | Incomplete (honest) | `0` paying firms today — zero fabricated numbers |

## What I would do differently

- Cross-check every JavaScript/TypeScript scenario summary against an independent calculation script on the first pass (rather than catching ending-cash drift afterward), and spell out the exact plan mix behind salary break-even customer counts right next to the headline number.

## Practice Questions

Practice: 11 of 12 (Domains 3 & 7 — 3.1 PPP Strategy, 3.2 The Moat, 7.4 The Financial Model and the Company Story; Q1 `1,500`, Q2 `8 mo`, Q10 order `2, 3, 4, 1`, Q11 `60%`)
Missed: Q12 (Domain 7 — 7.4 The Financial Model and the Company Story; submitted `A`, official key is `C`: services pay soonest, recurring revenue builds as customers stay, and training follows deployments)

## Reflection

- What I learned: A financial model works when break-even, runway, build-vs-rent (counting ops and running costs, not servers alone), and compounding dilution are checked from the actual numbers—with growth tied to measured channel rates plus a slower case, retention tied to real history and integration switching costs instead of industry averages, and marketplace fee changes modeled directly against a direct channel to show where pivoting pays. The First Reference Worker stays trustworthy when its limits sit plainly beside what it can do, and the usual earning sequence starts with services, then recurring revenue, then training and enablement.
- What was hard, and how I got past it: Building a disciplined 12-month plan honestly while ScopeBrim still has zero paying customers, zero live channel CAC, and zero billed ops spend—I modeled 3 labeled scenarios (`$2,120.00` / `$8,492.00` / `$20,244.00` ending cash, cross-checked in Python), checked the `1,631` jobs/mo build-vs-rent crossover including founder ops time, chose `BOOTSTRAP` based on contribution and control, wrote `reference-worker.md` with clear can/cannot limits, and kept every unmeasured assumption flagged (`124/124` passed across `32` files).
- What I will learn next on my own: Replacing modeled contribution, churn, and channel assumptions with measured pilot data once paying agencies go live, checking FX/withholding/tax rules for receiving foreign revenue into Pakistan with a qualified adviser, and re-running the marketplace-fee crossover and First Reference Worker limits once real staging usage exists.

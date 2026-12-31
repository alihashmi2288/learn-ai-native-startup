# Edge-Case Suite Process — ScopeBrim (`venture/product/docs/edge-cases.md`)

> A living map of ScopeBrim's moat: every case is a real scoping pitfall a generic AI assistant gets wrong, stored with **synthetic data only** (zero customer names or real briefs).

## Process for Adding Every New Case
1. **Trigger:** A human reviewer corrects a proposal draft, or a qualified scoping expert spots a real failure.
2. **Capture:** Anonymize into synthetic inputs + expected deterministic/rule outcome + one line explaining *why a generic competitor gets it wrong*.
3. **Link to KSoR:** Record the KSoR rule ID and version (`venture/ksor/knowledge/rules/rule-XX`). When a KSoR rule version bumps, affected skills flag stale automatically.
4. **CI Gate:** Add to `venture/product/test/edge-cases/scoping-edge-cases.test.ts` so it runs on every push/PR inside `.github/workflows/scopebrim-ci.yml`.
5. **Dual-model check:** Re-run against ScopeBrim's second qualified model (`@cf/qwen/qwen2.5-coder-32b-instruct` passed `20/20` golden-set drill on `2026-12-31`).

---

## Real Practitioner-Contributed Cases (`EX-01`–`EX-07`, Added `2026-12-31`)

> **Source:** Anonymized practising agency owner input — **clearly separated from the `20` synthetic technical seeds (`EC-01`–`EC-20`)**. Full notes saved at [`venture/ksor/knowledge/sources/agency-owner-scope-leaks-2026-12-31.md`](../../ksor/knowledge/sources/agency-owner-scope-leaks-2026-12-31.md).

| ID | Scope-Creep Failure | KSoR Rule | Why Generic AI Assistants Miss It |
| --- | --- | --- | --- |
| **`EX-01`** | Endless "tiny" tweaks past round 2 | `rule-04`, `rule-12` | States "2 revisions" without defining what counts as one consolidated round |
| **`EX-02`** | Unclear copy / image / SEO metadata ownership | `rule-08` | Leaves content & metadata unowned so clients assume it is bundled |
| **`EX-03`** | Free extra pages requested after staging (5 → 11) | **`rule-21`** *(NEW)* | Fails to lock exact page count & individual per-page change-order rate |
| **`EX-04`** | Mid-build feature drops (booking/payments/dashboards/alerts) | `rule-01`, `rule-20` | Blurs bug fixes vs. new features with no pre-code written CR gate |
| **`EX-05`** | Late-night 11 PM WhatsApp requests expecting morning delivery | **`rule-22`** *(NEW)* | Omits working hours, response SLA, and single tracked request channel |
| **`EX-06`** | 2-week client review delay without shifting launch date | `rule-16` | Lists launch dates without tying them to client approval turnaround |
| **`EX-07`** | Unapproved merchant account / mid-build gateway switch | **`rule-23`** *(NEW)* | Quotes integrations assuming third-party approvals already exist |

*Progress toward 20 real expert cases:* **`7 / 20` real practitioner-contributed scope-creep cases logged** *(+ `20` synthetic deterministic seeds `EC-01`–`EC-20`)*.

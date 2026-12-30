# Edge-Case Suite Process — ScopeBrim (`venture/product/docs/edge-cases.md`)

> A living map of ScopeBrim's moat: every case is a real scoping pitfall a generic AI assistant gets wrong, stored with **synthetic data only** (zero customer names or real briefs).

## Process for Adding Every New Case
1. **Trigger:** A human reviewer corrects a proposal draft, or a qualified scoping expert spots a real failure.
2. **Capture:** Anonymize into synthetic inputs + expected deterministic/rule outcome + one line explaining *why a generic competitor gets it wrong*.
3. **Link to KSoR:** Record the KSoR rule ID and version (`venture/ksor/knowledge/rules/rule-XX`). When a KSoR rule version bumps, affected skills flag stale automatically.
4. **CI Gate:** Add to `venture/product/test/edge-cases/scoping-edge-cases.test.ts` so it runs on every push/PR inside `.github/workflows/scopebrim-ci.yml`.
5. **Dual-model check:** Re-run against ScopeBrim's second qualified model before claiming model independence (`[PENDING live second-model API run]`).

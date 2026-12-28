# Minimum Feature Spec Template — ScopeBrim (`venture/docs/operations/spec-template.md`)

> **Rule:** **No feature reaches Claude Code / Codex without filling this 1-page minimum spec first.** Prevents one-line prompts from creating silent technical debt or scope creep.

```markdown
# Feature Spec: <Short Name>

- **Problem:** What concrete customer pain or risk does this solve?
- **User evidence (meets `venture/docs/scope.md` rule):** Link to `INT-XX` interviews, pilot log, or security/CI bug (`0` requests = defer unless security/integrity!).
- **Done when:** One falsifiable sentence defining completion + exact test proving it.
- **Failure cases (at least 3):**
  1. Missing / malformed input:
  2. External API / filter timeout:
  3. Permission / unpaid workspace / wrong role:
- **Tenant impact:** Which store(s) in `venture/product/docs/stores.md` change? Does `company_id` RLS + cross-tenant test cover it?
- **Cost impact:** Estimated model/runtime/Container cost per job inside `$0–$20/mo` cap.
- **Security docs check:** Does this affect `security-page.md`, `subprocessors.md`, or `questionnaire.md`?
```

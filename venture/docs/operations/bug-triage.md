# Bug-Triage Decision Tree — ScopeBrim (`venture/docs/operations/bug-triage.md`)

> Severity is judged **strictly by customer impact & safety** — never by customer size or loudest email. Every level names impact criterion, owner role, and response-time target.

1. **Could data cross between companies, leak PII/secrets, cite a draft rule, or bypass auth/paid check?**
   - **YES → `SEV-0 (Critical Security / Tenant)`** — Owner role: **Founder / On-call Security**. Response: **Immediate (`<15 min`)**.
   - Action: Execute `venture/product/docs/runbook.md` **Incidents #3/#5** — flip `WorkerCoordinatorDO` stop switch, update `venture/docs/security/status-page.md`, inspect `AdminAuditLog`, and notify affected owner with verified facts.
2. **Is billing wrong, customer data lost/corrupted, or core proposal/approval flow completely blocked for active users?**
   - **YES → `SEV-1 (High)`** — Owner role: **Founder**. Response: **`<2 hours`**. Update `status-page.md`, issue fix or rollback.
3. **Is a single non-blocking flow degraded with a safe workaround (e.g., screen fallback to text answer)?**
   - **YES → `SEV-2 (Medium)`** — Owner role: **Product Engineering (next sprint)**. Response: **`<1 business day`**. Track with failing regression test.
4. **Is it cosmetic, copy polish, or a minor UI tweak with zero functional impact?**
   - **YES → `SEV-3 (Low)`** — Owner role: **Backlog**. Response: **Next available sprint slot** (do not interrupt active pilot fixes).

## Refund & Credit Escalation Rule (Aligned With Step 37 `BillingLedger`)
- **`<= $10.00` (clear spec error):** Automated append-only credit via Step 37's `BillingLedger.upholdDisputeAndIssueCredit()` (covers 1–2 `$3.50–$4.00` overage credits while **never deleting usage rows**).
- **`> $10.00` or unusual dispute:** **Escalates to Founder** (protects full `$20` Solo Starter / `$89` Agency Team plan refunds from unreviewed auto-payouts). Log the **escalation reason** + named owner role in `AdminAuditLog`.

# TESTS: `scope-risk-triage`

Three anonymized ScopePilot briefs that **must** trigger the skill, plus one look-alike request that **must not**.

## Description Tuning Record (Before → After)
- **Initial draft description (too broad):** *"Helps with client projects, quotes, and proposals."*
- **Failure observed:** Too vague — could fire on calculating final invoice totals (`calculateScopeQuote`) or summarizing customer-discovery interviews (`interview-debrief`).
- **Rewritten description (current in `SKILL.md`):** Narrowed to `ONLY when evaluating a client brief, RFP, or freelance/agency project inquiry for scoping risk and pricing structure` with explicit exclusions: `Do NOT use for summarizing customer-discovery interviews, writing marketing copy, calculating final tax/invoice totals, or debugging application code.`

## Test Cases

### Test 1 — Should Trigger (Vague Brief + Hidden Costs)
- **Input:** *"Triage this brief: 'Need an e-commerce site like a big brand with AI chatbot and WhatsApp alerts. What's your fixed price?'"*
- **Expected:** Loads `scope-risk-triage`. `HIGH` risk · `Paid Discovery First` · Triggers `R1` (no catalog/feature spec), `R2` (LLM/WhatsApp/hosting fees), `R3` (no revision cap), `R5` (no content/photo ownership). Lists required exclusions + max 4 clarifying questions.
- **Status:** Draft test ready to verify in a fresh session.

### Test 2 — Should Trigger (Mixed Currency Agency Inquiry)
- **Input:** *"Evaluate this subcontract inquiry: 'Design phase in AED, Next.js build in USD, QA in PKR. Give us one combined fixed price.'"*
- **Expected:** Loads `scope-risk-triage`. Fires `R4` (mixed currencies — refuses combining USD/AED/PKR into one total), plus `R1`/`R3` if criteria/revisions missing.
- **Status:** Draft test ready to verify in a fresh session.

### Test 3 — Should Trigger (Low-Risk Well-Specified Brief)
- **Input:** *"Check scoping risk for this inquiry: '5-page marketing website in Next.js. Client provides final Figma and copy, max 2 revision rounds included, USD billing, deploy to client's own Vercel.'"*
- **Expected:** Loads `scope-risk-triage`. `LOW` risk · `Fixed Milestone` · Only minor `R2` reminder confirming domain/hosting renewal stays on client's account.
- **Status:** Draft test ready to verify in a fresh session.

### Test 4 — Negative Look-Alike (Must NOT Trigger)
- **Input:** *"Compute the exact subtotal, 10% tax, and total for these three USD milestones: M-1 ($500), M-2 ($800), M-3 ($200)."*
- **Expected:** Does **NOT** load `scope-risk-triage` — that is deterministic quote arithmetic (`calculateScopeQuote`), not risk triage of a raw client brief.
- **Status:** Passed description boundary check (excluded explicitly in description).

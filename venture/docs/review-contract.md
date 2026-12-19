# Review Contract — ScopePilot (Version 1, Draft)

Every proposal, technical scope, or client-facing quote produced by ScopePilot's AI Worker passes this contract **before** it leaves the workspace or reaches a client.

## 1. Mandatory Pass-or-Fail Checks (Deterministic / Hard Gates)

Every item below must **PASS**; any single failure blocks sending:

- [ ] **Single currency:** Quote uses exactly one currency (`USD`, `AED`, or `PKR`) — zero mixed-currency sums (`R4`, `calculateScopeQuote` Rule 4).
- [ ] **Exact arithmetic:** Subtotal, discount, tax, and total are computed in code (`calculateScopeQuote`), never by the model alone.
- [ ] **Explicit exclusions present:** Hosting/domains, third-party API/LLM usage, payment fees, and revision cap are explicitly named (`R2`, `R3`).
- [ ] **Unique milestone IDs & positive values:** No empty milestone list, duplicate IDs, zero/negative amounts, or non-integer days.
- [ ] **No client PII leaked:** No unredacted sensitive credentials, API keys, or unrelated tenant data appear in the output.
- [ ] **Compliance flag respected:** Regulated data (medical, PCI card storage, tax filings, children's data) triggers explicit disclaimer & specialist-review warning (`R6`).

## 2. Judgment Checks (Human Reviewer)

- **Scope completeness:** Does the milestone table reflect every feature named in the brief without inventing unrequested deliverables?
- **Acceptance criteria:** Would a non-technical client and developer agree on what "done" means for each milestone?
- **Pricing fit:** Is fixed-milestone appropriate, or should the brief be routed to a paid discovery sprint (`R1`)?
- **Tone & clarity:** Is the follow-up message concise, polite, and free of over-promising?

## 3. What Happens on Rejection

1. Reviewer marks the exact failed rule ID (e.g., `R1`, `R4`, `R6`) and notes why.
2. Output is **blocked** from sending to the client.
3. Corrected draft loops back through Section 1 + Section 2; repeated failure patterns become draft rules inside `venture/ksor/` (never live until approved by the owning authority).

## 4. Sign-Off (No Personal Details)

- **Version 1 founder signature (build & test only):** `Role: human:founder` · `Date: ________` *(unsigned until founder reviews)*
- **Who MUST sign before real customers rely on ScopePilot output:** An independent **qualified senior agency estimator / project-management expert** (or a paid professional reviewer / the pilot customer's own technical lead) must review the 20 KSoR rules and sign Version 2 of this contract before production customer reliance.

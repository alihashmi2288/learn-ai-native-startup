# Idea Gate — ScopeBrim (Step 15, Honest `HOLD` Gate)

> **Integrity rule:** Zero fabricated interviews, prototype sessions, pilots, or letters of intent. Passing an honest gate requires marking what is **not passed yet** plainly — never pretending unrun discovery passed.
>
> **Dated Update (`2026-12-31`, preserving original `2026-12-19` Defence 2 snapshot below):**
> - **Gate 1 (`Problem`):** **`10 / 10` real anonymized Karachi interviews** are now completed (`2026-12-22` to `2026-12-29`; `2` friends, `3` referrals, `5` strangers; pre-Q1 consent; Urdu→EN disclosed — see [`synthesis-2.md`](../evidence/interviews/synthesis-2.md)). Result: **PARTLY PASSED / MIXED** — A2 confirmed `10/10`, A3 volume confirmed `10/10` (Q8 actual `$` spend still unmeasured), A1 mixed (`10/10` concrete scope creep & `8/10` reject generic generators, but simple sites take `20–45 min`, only `5/10` hit `>=2 hrs`, Q4 unbilled hours uncounted).
> - **Gate 2 (`Solution fit`):** **`5 / 5` recalled Roman Urdu → English prototype opinions** logged (`P-01`–`P-05` during `INT-01`–`INT-05`) and [`solution-concept.md`](solution-concept.md) updated to **v2** (editable market rate cards, transparent frontend/backend/integration hours & sources, ChatGPT differentiation, cleaner UI). Live click-by-click behaviour observations remain `[NOT RECORDED]` → **PARTLY PASSED**.
> - **Gate 3 (`Enough signal to build`):** Still **NOT PASSED (`0` signed pilot agreements / LOIs / paid pilots)**.
> - **Overall Decision remains unchanged:** **`HOLD`** *(do not flip to `PROCEED` until ≥2 agencies sign a 1-page pilot agreement / LOI and live click-by-click behaviour sessions confirm the core flow)*.
>
> *(The table and exit Qs below preserve the original `2026-12-19` pre-import Idea Gate snapshot recorded in Defence 2 `https://youtu.be/q8FwgjikBA8`.)*

---

## 1. The Four Gates

| Gate | Status | Linked Evidence FOR | Linked Evidence AGAINST / Missing |
| --- | --- | --- | --- |
| **1. Problem is real and specific** | **NOT PASSED YET** | Sharpened, falsifiable v4 problem statement with 3 ranked assumptions and pre-committed kill criteria ([`problem.md`](problem.md)); real competitor pricing & G2 review themes ([`market.md`](market.md)). | **`0 / 10` real interviews completed** ([`synthesis-1.md`](../evidence/interviews/synthesis-1.md), [`synthesis-2.md`](../evidence/interviews/synthesis-2.md), [`discovery-tracker.csv`](../evidence/discovery-tracker.csv) headers only). Cannot confirm real frequency or unbilled rework yet. |
| **2. Solution fits the problem found** | **NOT PASSED YET** | Throwaway single-interaction prop built cleanly with synthetic data ([`solution-concept.md`](solution-concept.md), [`venture/prototype/index.html`](../prototype/index.html)). | **`0 / 5` real prototype sessions completed** ([`prototype-sessions.md`](../evidence/prototype-sessions.md)). Solution concept has **not** yet changed in response to real user behavior. |
| **3. Enough signal to build** | **NOT PASSED YET** | Zero polite-yes compliments falsely counted as signals. | **`0` pilot agreements, `0` signed letters of intent, `0` referrals** from target buyers. |
| **4. A price that could leave a margin** | **PARTLY PASSED** | Tested cost model ([`model.ts`](../toolkit/cost-model/model.ts), 4/4 tests) shows positive **`$1.98` Contribution I (`49.5%`)** at `$4.00/job` & 5 min QA; deterministic code math costs `$0.00` ([`first-price.md`](first-price.md)). | `reviewMinutesPerJob`, `pricePerJob`, and `volume` are still **`guessed`** (zero `INT-XX` spend quotes). Doubling QA to 10 min flips Contribution I **negative (`-$0.0194/job`)**. |

---

## 2. The Founder's Playbook Exit Questions

1. **Is the problem real and specific?** *Specific: yes (`problem.md` v4). Proven real with target strangers: **not yet** (`0/10` interviews).*
2. **Does our solution address the problem we found?** *Not yet tested against real behavior (`0/5` sessions).*
3. **Do we have enough evidence to justify building the full MVP?** ***No.** Zero buyer commitments or actions yet — building paid MVP infra now would violate the Idea Gate rule.*
4. **Could a first price leave a margin?** *Yes on paper (`$1.98/job` at 5 min QA, or `~$3.98/job` self-serve), with **human QA minutes** clearly identified as the make-or-break lever.*

---

## 3. Gate Decision (Honest Exit)

- **Decision:** **`HOLD — Return to Steps 12 & 14 (Do NOT proceed to paid MVP yet)`**
- **Why this follows from the evidence:**
  - Every artifact before real fieldwork is ready and tested (workspace, tiny worker, quote math, skills, RLS SQL, eval harness, vertical/PPP screen, 20 draft KSoR rules, market map, discovery kit, cost model, synthetic prop).
  - However, **zero real customer actions** exist yet. Moving straight into a paid MVP build would skip the very validation the Idea Gate protects.
- **Options weighed honestly:**
  - *Proceed now:* Rejected — violates Gates 1–3 (`0/10` interviews, `0/5` sessions, `0` signals).
  - *Pivot now:* Premature — no disconfirming evidence from real strangers yet.
  - *Start as a service first:* **Top candidate once interviews land** if agencies want reviewed scopes more than self-serve software (at `$15–$25+` per reviewed proposal, avoiding the `$4` QA trap).
  - *Park:* Premature — no evidence yet that the problem is dead.
- **Exact evidence that reverses this HOLD:**
  - Complete **10 real interviews** (minimum floor 5) + **5 real prototype sessions** using `consent.md` and `discovery-tracker.csv`.
  - **Unlock `PROCEED` (or `SERVICE FIRST`)** only when: Gate 1 thresholds met (`≥6/10` spend ≥2 hrs; `≥4/10` unbilled rework in 6 mo), ≥1 concept improvement logged from real behavior, and **≥2 concrete buyer signals** (pilot agreement with real anonymized workflow, LOI, or paid pilot invoice).
  - **Trigger `PIVOT` or `PARK`** if interviews falsify `A1` or `A3` per `problem.md` kill criteria — without moving the goalposts.

---

## 4. Vertical Decision Status (`vertical-decision.md`)

- **Entry route (PPP):** Remains **native-first records (Neon + forced RLS) + MCP piggyback (Claude/ChatGPT)** pending Step 12 interview verification of what incumbent tools buyers actually run.
- **Final status:** **Kept as `draft (locked pending real interviews)`** — will be flipped to `final` when real Step 12/14 evidence is committed under `step-15-done-v2`.

---

## 5. One Thing the AI Found That I Had Missed

The **Step 13 sensitivity cliff (`99.0%` of direct cost is human review minutes)** fundamentally separates two companies:
1. **Self-serve software** (`~$0.02/job` variable cost, buyer checks their own draft with deterministic `quote.ts` checks → `$4/job` works).
2. **Done-for-you scoping service** (`$2.02–$4.02/job` direct cost → `$4/job` loses money at 10 min QA; must price `$15–$25+` per reviewed proposal).

Earlier I treated "work vs. software" as a positioning choice — the cost model proved it is an **existential pricing fork** that Step 12 interviews must test explicitly.

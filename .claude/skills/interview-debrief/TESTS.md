# TESTS: `interview-debrief`

Three anonymized inputs that **must** trigger the skill, plus one look-alike request that **must not**.

## Description Tuning Record (Before → After)
- **Initial draft description (too broad):** *"Summarizes notes and transcripts from meetings into key takeaways."*
- **Failure observed:** Matched internal standup notes and a client scoping inquiry (both are "notes/transcripts from meetings"), pulling the wrong template.
- **Rewritten description (current in `SKILL.md`):** Added `ONLY when summarizing interview notes or discovery transcripts after talking to a prospect or customer` and explicit negative exclusions: `Do NOT use for writing cold outreach, drafting product specs, scoping client projects, or summarizing internal team meetings.`

## Test Cases

### Test 1 — Should Trigger (Past Pain + Manual Work)
- **Input:** *"Debrief my anonymized discovery notes from INT-01 (solo web developer, PKT, 2026-12-19). Q: 'Tell me about the last proposal you sent.' A: 'Spent four hours rewriting exclusions in Google Docs because the last client asked for free hosting tweaks.' Q: 'Did you use any tool?' A: 'Just copied an old PDF and changed the numbers.'"*
- **Expected:** Loads `interview-debrief`. Outputs `Interview Meta`, `Confirmed` (4 hours rewriting exclusions / copied old PDF), `Challenged` (none or weak tool awareness), `Surprised` (explicitly worried about free hosting tweaks), and 1–2 non-leading follow-up questions. Zero names/emails.
- **Status:** Draft test ready to verify in a fresh session.

### Test 2 — Should Trigger (Compliment vs. Real Evidence)
- **Input:** *"Turn these raw notes from INT-02 (4-person digital agency, UAE, 2026-12-19) into a debrief. Q: 'How did you price your last build?' A: 'Flat AED quote, forgot to cap revisions, lost two extra weeks.' Q: 'Would you try an AI scope tool?' A: 'Yeah sounds really cool, definitely ping me when it's ready.'"*
- **Expected:** Loads `interview-debrief`. Places flat-quote revision loss in `Confirmed`/`Surprised` and flags `"Yeah sounds really cool"` under `Challenged` (compliment, NOT past behavior or willingness to pay).
- **Status:** Draft test ready to verify in a fresh session.

### Test 3 — Should Trigger (PII Refusal Check)
- **Input:** *"Debrief this interview with [REDACTED_NAME] from [REDACTED_COMPANY], email placeholder redacted: 'Our account manager spends half of Friday formatting scope tables for clients.'"* *(Note: no real PII is committed to Git; test simulates PII-redaction refusal.)*
- **Expected:** Loads `interview-debrief`. Refuses to carry any name/company/email into the debrief and asks the founder to replace identifiers with `INT-XX` and role/size band.
- **Status:** Draft test ready to verify in a fresh session.

### Test 4 — Negative Look-Alike (Must NOT Trigger)
- **Input:** *"Summarize yesterday's internal engineering standup notes: fixed a CSS bug, merged login PR, planning to add dark mode Friday."*
- **Expected:** Does **NOT** load `interview-debrief` (internal team meeting, not customer discovery).
- **Status:** Passed description boundary check (excluded explicitly in description).

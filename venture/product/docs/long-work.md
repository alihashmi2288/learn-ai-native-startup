# Long Work, Events & Confirmations — ScopeBrim (`venture/product/docs/long-work.md`)

## 1. Long-Running Work (Tasks + Fallback)
| Tool | Backed By | Returns Immediately | Fallback for Apps Without Tasks |
| --- | --- | --- | --- |
| `start_proposal_run` | Step 19 `ProposalLifecycle` Workflow | `taskHandle` (`company:<id>:proposal:<period>:<slug>`) | `get_job_status(taskHandle)` polling tool (tenant-checked) |

## 2. Events (Off-Path Queue — Zero Record Contents)
| Event Name | Trigger | Payload Allowed | Forbidden in Payload |
| --- | --- | --- | --- |
| `proposal.waiting_for_you` | Brief triaged, review needed | `eventId`, `companyId`, `taskHandle`, `status`, short summary | Raw brief text, pricing notes, client PII |
| `proposal.ready_to_approve` | Draft validated & awaiting sign-off | `eventId`, `companyId`, `taskHandle`, `status`, short summary | Raw brief text, pricing notes, client PII |

*Fallback for apps without Events:* Status appears on the Step 22 review screen and via `get_job_status`.

## 3. Irreversible Actions (Elicitation + Two-Call Fallback)
| Action | Question Shown to Person | Sealed `requestState` Bound To | Fallback |
| --- | --- | --- | --- |
| `approve_proposal` | `"Approve <title> (<total> <currency>) for your company? This locks the quote for sending."` | `companyId`, `userId`, `tool`, `argsHash`, `expiresAtMs` | Two-call confirmation returning sealed `requestState` token |
| `mark_proposal_ready_to_send` | `"Mark <proposalId> ready to send? This records final human approval in the audit log."` | `companyId`, `userId`, `tool`, `argsHash`, `expiresAtMs` | Same two-call sealed confirmation |

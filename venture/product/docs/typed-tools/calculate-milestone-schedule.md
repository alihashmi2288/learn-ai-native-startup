# Typed Tool Spec: `calculate_milestone_schedule` (`venture/product/docs/typed-tools/calculate-milestone-schedule.md`)

> **Why turn reasoning into code?** Repeated milestone-split and due-date arithmetic wastes model tokens and risks rounding or calendar errors. Replacing that reasoning step with a plain typed function cuts per-call model cost to **`$0.00`** and makes sums exact.

- **Inputs (typed):** `totalMinor` (integer minor-unit string), `currency` (`USD | AED | PKR`), `startDateIso` (`YYYY-MM-DD`), `milestones[]` (`{ label, percent, offsetDays }`, percents must sum to `100`).
- **Outputs (typed):** exact `items[]` (`{ label, amountMinor, dueDateIso }`), `totalCheckMinor` (guaranteed equal to `totalMinor` by placing rounding remainder on the final milestone), `modelCalls: 0`.
- **Failure cases:** Empty milestones, percents not summing to `100`, invalid `startDateIso`, negative `offsetDays`, invalid `totalMinor`.
- **Approval owner:** Founder (`Who decided: Me`, `2026-12-30`).

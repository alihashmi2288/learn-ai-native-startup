# Neon Backup Restore Drill — ScopeBrim (`venture/product/docs/restore-drill.md`)

> **Status (`2026-12-31`): `PASSED LIVE`** — Executed cleanly in Neon Console on project **`Ai native startup`** (`patient-salad-28547720`, AWS `us-east-2` Ohio, **PostgreSQL `18`**, Free plan `6-hour` history retention).
> **Raw screenshot evidence:** [neon-pitr-restore-drill.png](./verification/browser/neon-pitr-restore-drill.png)

## Restore Procedure (Point-in-Time Branch Restore)
1. In Neon Console (or `neonctl`), create a restore branch from a past point in time (within Free plan's `6-hour` window, or longer on paid plan):
   ```powershell
   neonctl branches create --name restore-drill-YYYY-MM-DD --parent production --timestamp "<ISO-UTC-PAST>"
   ```
2. Run read-only SQL checks directly against the restored branch (**never** overwrite `production`!).
3. Confirm row counts across core tables.
4. Delete the temporary drill branch immediately afterward.

## Latest Live Drill Record (`2026-12-31`)
- **Date run:** `2026-12-31` (`00:42 PKT` / `2026-12-30T19:42Z`)
- **Project / Parent branch:** `Ai native startup` (`patient-salad-28547720`) → parent branch **`production`** (`br-billowing-firefly-bogafljr`, default branch, `32.83 MB`, **PostgreSQL 18**)
- **Restore branch created:** `restore-drill-2026-12-31` (`br-hidden-star-boqypb4j`, auto-expire 24h)
- **Target restore timestamp:** **`2026-12-30 21:00 PKT`** (`2026-12-30T16:00:00Z` — **3 hours 42 min earlier**, inside Free plan's `6-hour` retention window)
- **Branch creation time:** Instant (~2s–5s; created `12:42:27 AM`, updated `12:42:28 AM PKT`)
- **6-table query result (real PITR proof!):** `ERROR: relation "org_members" does not exist (SQLSTATE 42P01)` — confirming the restored branch genuinely rolled back to `2026-12-30T16:00Z`, **before** `002_org_members_rls.sql` ran at `19:31Z`!
- **5-table query result (`298ms` in Neon SQL Editor on `restore-drill-2026-12-31`):**
  | Table | Restored Row Count |
  | --- | :---: |
  | `proposals` | **`0`** |
  | `dsor_audit` | **`0`** |
  | `case_records` | **`0`** |
  | `usage_events` | **`0`** |
  | `passages` | **`0`** |
- **Cleanup verified:** Temporary branch **`restore-drill-2026-12-31`** permanently deleted after verification (project back to `1` branch: `production`).
- **Real surprises / runbook updates discovered:**
  1. Neon project runs **PostgreSQL `18`** (updating earlier `17` wording) and its single default branch is literally named **`production`** (not `staging`).
  2. Free plan PITR history retention is **`6 hours`** — once paying agencies onboard, upgrade retention or add scheduled logical exports so backups cover `7–30 days`.

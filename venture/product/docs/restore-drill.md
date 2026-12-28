# Neon Backup Restore Drill — ScopeBrim (`venture/product/docs/restore-drill.md`)

> **Status:** **`[PENDING LIVE NEON PRODUCTION BRANCH]`** — commands prepared below; founder executes once production Neon holds real pilot data.

## Restore Procedure (Point-in-Time Branch Restore)
1. In the Neon Console (or `neonctl`), create a restore branch from **yesterday's timestamp**:
   ```powershell
   neonctl branches create --name restore-drill-YYYY-MM-DD --parent main --timestamp "<ISO-UTC-YESTERDAY>"
   ```
2. Point a **read-only** local verification connection at the restored branch (never overwrite `main`!).
3. Verify table row counts match expected totals:
   ```sql
   SELECT 'proposals' AS tbl, count(*) FROM proposals
   UNION ALL SELECT 'case_records', count(*) FROM case_records
   UNION ALL SELECT 'usage_events', count(*) FROM usage_events
   UNION ALL SELECT 'passages', count(*) FROM passages;
   ```
4. Verify one synthetic company's month (`SET LOCAL app.company_id = '<company>'`) matches the live source total.
5. Delete the temporary drill branch afterward (`neonctl branches delete restore-drill-YYYY-MM-DD`).

## Latest Drill Record
- Date run: `[PENDING]`
- Row counts matched: `[PENDING]`
- Time to restore: `[PENDING]`
- Surprises / runbook edits: `[PENDING]`

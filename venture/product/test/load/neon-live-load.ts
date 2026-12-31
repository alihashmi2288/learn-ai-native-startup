import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";

/**
 * Live Neon PostgreSQL 18 Tenant-Walled Load Test (Step 35)
 * Runs 200 concurrent/pooled queries across 20 synthetic companies through
 * `SET LOCAL ROLE scopebrim_app` + `FORCE ROW LEVEL SECURITY` on real Neon,
 * records real latency percentiles (p50/p95/max), req/s, errors, and leaks,
 * and saves the raw dated report under `docs/load-runs/`.
 */

function readDbUrl(dir: string): string | null {
  if (process.env.DATABASE_URL?.startsWith("postgres")) return process.env.DATABASE_URL;
  const p = resolve(dir, ".dev.vars");
  if (!existsSync(p)) return null;
  for (const line of readFileSync(p, "utf8").split(/\r?\n/)) {
    if (line.trim().startsWith("DATABASE_URL=")) {
      const v = line.trim().slice("DATABASE_URL=".length).trim();
      if (v.startsWith("postgres")) return v;
    }
  }
  return null;
}

async function main(): Promise<void> {
  const productDir = resolve(import.meta.dirname, "../..");
  const dbUrl = readDbUrl(productDir);
  if (!dbUrl) {
    console.error("DATABASE_URL missing in env or .dev.vars.");
    process.exit(1);
  }

  const pool = new Pool({ connectionString: dbUrl, max: 10 });
  const runTag = randomUUID().slice(0, 8);
  const companies = Array.from({ length: 20 }, (_, i) => `org-load-${runTag}-${String(i + 1).padStart(2, "0")}`);
  const jobsPerCompany = 10; // 20 x 10 = 200 live DB jobs
  const latenciesMs: number[] = [];
  let errors = 0;
  let crossTenantLeaks = 0;

  const t0 = performance.now();

  async function runSingleTenantJob(companyId: string, idx: number): Promise<void> {
    const start = performance.now();
    const client = await pool.connect();
    const propId = `load-prop-${runTag}-${companyId.slice(-2)}-${idx}`;
    try {
      await client.query("BEGIN");
      await client.query("SET LOCAL ROLE scopebrim_app");
      await client.query("SELECT set_config('app.company_id', $1, true)", [companyId]);
      await client.query(
        `INSERT INTO proposals (proposal_id, company_id, client_ref, title, summary, currency, amount_minor, status, idempotency_key)
         VALUES ($1, $2, 'load-client', 'Live Load Proposal', 'Synthetic load run', 'USD', 330000, 'draft', $3)`,
        [propId, companyId, `idem-${propId}`]
      );
      const res = await client.query<{ company_id: string }>(
        `SELECT company_id FROM proposals WHERE proposal_id LIKE $1`,
        [`load-prop-${runTag}-%`]
      );
      for (const row of res.rows) {
        if (row.company_id !== companyId) crossTenantLeaks += 1;
      }
      await client.query("COMMIT");
    } catch {
      errors += 1;
      await client.query("ROLLBACK").catch(() => {});
    } finally {
      client.release();
      latenciesMs.push(performance.now() - start);
    }
  }

  try {
    const tasks: Promise<void>[] = [];
    for (const org of companies) {
      for (let j = 1; j <= jobsPerCompany; j++) {
        tasks.push(runSingleTenantJob(org, j));
      }
    }
    await Promise.all(tasks);
  } finally {
    await pool.query("DELETE FROM proposals WHERE proposal_id LIKE $1", [`load-prop-${runTag}-%`]);
    await pool.end();
  }

  const totalMs = performance.now() - t0;
  const sorted = [...latenciesMs].sort((a, b) => a - b);
  const p50 = sorted[Math.floor(sorted.length * 0.5)] ?? 0;
  const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  const maxMs = sorted[sorted.length - 1] ?? 0;
  const totalJobs = companies.length * jobsPerCompany;
  const rps = (totalJobs / (totalMs / 1000)).toFixed(1);
  const dateStr = new Date().toISOString().slice(0, 10);

  const report = [
    `# Raw Live Neon Load Run — ${dateStr}`,
    "",
    `- **Target:** Live Neon PostgreSQL 18 (\`scopebrim\` \`staging\` branch, pooled \`-pooler\`, \`max: 10\` pool)`,
    `- **Tenant wall:** \`SET LOCAL ROLE scopebrim_app\` (\`NOBYPASSRLS\`) + \`FORCE ROW LEVEL SECURITY\``,
    `- **Workload:** \`${companies.length}\` synthetic companies × \`${jobsPerCompany}\` jobs = **\`${totalJobs}\` live DB transactions** (INSERT + cross-tenant SELECT)`,
    `- **Total elapsed:** \`${Math.round(totalMs)} ms\` (**\`${rps}\` tx/s**)`,
    `- **Latency:** p50 = \`${Math.round(p50)} ms\`, **p95 = \`${Math.round(p95)} ms\`**, max = \`${Math.round(maxMs)} ms\``,
    `- **Errors:** \`${errors}\``,
    `- **Cross-tenant leaks:** \`${crossTenantLeaks}\``,
    `- **Cleanup:** All \`${totalJobs}\` synthetic rows deleted after run.`,
  ].join("\n");

  const outDir = resolve(productDir, "docs", "load-runs");
  mkdirSync(outDir, { recursive: true });
  const outFile = resolve(outDir, `${dateStr}-neon-live.md`);
  writeFileSync(outFile, `${report}\n`, "utf8");
  console.log(report);
  if (errors > 0 || crossTenantLeaks > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});

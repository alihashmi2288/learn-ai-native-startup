import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Client } from "pg";
import { hashPassword } from "../auth/password.ts";

/**
 * Loads DATABASE_URL from process.env or local git-ignored `.dev.vars`
 * without ever printing credentials.
 */
export function resolveDatabaseUrl(productDir: string): string | null {
  if (process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith("postgres")) {
    return process.env.DATABASE_URL;
  }
  const devVarsPath = resolve(productDir, ".dev.vars");
  if (!existsSync(devVarsPath)) return null;
  const raw = readFileSync(devVarsPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith("DATABASE_URL=")) {
      const val = trimmed.slice("DATABASE_URL=".length).trim();
      if (val.startsWith("postgres") && !val.includes("CHANGE_ME") && !val.includes("PASTE_YOUR")) {
        return val;
      }
    }
  }
  return null;
}

export async function runMigrations(databaseUrl: string, productDir: string): Promise<{ readonly applied: readonly string[] }> {
  const migrationFiles = [
    "001_scopebrim_rls.sql",
    "002_org_members_rls.sql",
    "003_dsor_and_oauth_rls.sql",
  ];
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    for (const file of migrationFiles) {
      const sql = readFileSync(resolve(productDir, "migrations", file), "utf8");
      await client.query(sql);
    }
    return { applied: migrationFiles };
  } finally {
    await client.end();
  }
}

/**
 * Idempotently seeds two isolated synthetic staging organizations with distinct
 * per-user PBKDF2-SHA256 password hashes (zero real PII; staging branch ONLY).
 * Passwords come from SANDBOX_HARBOR_PASSWORD / SANDBOX_CRESCENT_PASSWORD env vars
 * or deterministic synthetic non-production passwords for local sandbox testing.
 */
export async function seedSyntheticSandbox(
  databaseUrl: string,
  passwords: { harborOwner: string; harborViewer: string; crescentOwner: string }
): Promise<{ readonly seededOrgs: readonly string[]; readonly seededUsers: readonly string[] }> {
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    const harborOwnerHash = await hashPassword(passwords.harborOwner);
    const harborViewerHash = await hashPassword(passwords.harborViewer);
    const crescentOwnerHash = await hashPassword(passwords.crescentOwner);

    await client.query(
      `INSERT INTO org_members (company_id, user_id, role, active, email, password_hash)
       VALUES
         ('org-harbor-studio', 'usr-harbor-owner', 'owner', true, 'owner@harbor.example', $1),
         ('org-harbor-studio', 'usr-harbor-viewer', 'viewer', true, 'viewer@harbor.example', $2),
         ('org-crescent-digital', 'usr-crescent-owner', 'owner', true, 'owner@crescent.example', $3)
       ON CONFLICT (company_id, user_id) DO UPDATE
         SET email = EXCLUDED.email,
             password_hash = EXCLUDED.password_hash,
             role = EXCLUDED.role,
             active = TRUE,
             updated_at = NOW()`,
      [harborOwnerHash, harborViewerHash, crescentOwnerHash]
    );

    // Seed one synthetic proposal per isolated org + one masked policy passage with supplier code SUP-4471
    await client.query(
      `INSERT INTO proposals (proposal_id, company_id, client_ref, title, summary, proposal_date, currency, amount_minor, status, exclusions, ksor_rules_cited, idempotency_key)
       VALUES
         ('prop-harbor-001', 'org-harbor-studio', 'client-harbor-synth', 'Harbor Studio — Next.js E-Commerce Storefront', 'Synthetic sandbox brief for Harbor Studio (2 revision rounds, single USD currency).', '2026-12-31', 'USD', 240000, 'awaiting_approval', '["Hosting & domain renewals","Paid Shopify/API fees","Extra revision rounds past 2"]'::jsonb, '[{"id":"rule-02","version":"1.0.0","status":"draft"}]'::jsonb, 'seed-harbor-001'),
         ('prop-crescent-001', 'org-crescent-digital', 'client-crescent-synth', 'Crescent Digital — Private UAE Portal', 'Synthetic isolated Company B proposal (must never appear for Harbor Studio).', '2026-12-31', 'AED', 850000, 'draft', '["Cloud hosting","Payment gateway fees"]'::jsonb, '[]'::jsonb, 'seed-crescent-001')
       ON CONFLICT (proposal_id) DO NOTHING`
    );

    await client.query(
      `INSERT INTO passages (passage_id, company_id, source_id, content_masked)
       VALUES
         ('pass-harbor-sup4471', 'org-harbor-studio', 'harbor-policy.md:L12-L18', 'Supplier code SUP-4471 (Cloud Hosting Vendor) is always billed pass-through directly to the client and excluded from fixed agency quotes.'),
         ('pass-crescent-zeta991', 'org-crescent-digital', 'crescent-secret.md:L1-L5', 'Confidential Crescent Digital internal rate code ZETA-991 applies only to Company B.')
       ON CONFLICT (passage_id) DO NOTHING`
    );

    return {
      seededOrgs: ["org-harbor-studio", "org-crescent-digital"],
      seededUsers: ["owner@harbor.example", "viewer@harbor.example", "owner@crescent.example"],
    };
  } finally {
    await client.end();
  }
}

// Run directly when invoked via `node src/db/migrate.ts`
const isMain = process.argv[1] && resolve(process.argv[1]).endsWith("migrate.ts");
if (isMain) {
  const productDir = resolve(import.meta.dirname, "../..");
  const dbUrl = resolveDatabaseUrl(productDir);
  if (!dbUrl) {
    console.error("DATABASE_URL not found in env or .dev.vars.");
    process.exit(1);
  }
  runMigrations(dbUrl, productDir)
    .then(async (res) => {
      console.log("Applied Neon migrations:", res.applied.join(", "));
      if (process.argv.includes("--seed-sandbox")) {
        const harborOwner = process.env.SANDBOX_HARBOR_PASSWORD ?? "HarborSandbox#2026!";
        const harborViewer = process.env.SANDBOX_VIEWER_PASSWORD ?? "ViewerSandbox#2026!";
        const crescentOwner = process.env.SANDBOX_CRESCENT_PASSWORD ?? "CrescentSandbox#2026!";
        const seeded = await seedSyntheticSandbox(dbUrl, { harborOwner, harborViewer, crescentOwner });
        console.log("Seeded synthetic staging orgs:", seeded.seededOrgs.join(", "));
      }
    })
    .catch((err) => {
      console.error("Migration failed:", err instanceof Error ? err.message : String(err));
      process.exit(1);
    });
}

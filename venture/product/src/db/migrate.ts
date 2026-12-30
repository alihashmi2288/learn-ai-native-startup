import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Client } from "pg";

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
  const migrationFiles = ["001_scopebrim_rls.sql", "002_org_members_rls.sql"];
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
    .then((res) => console.log("Applied Neon migrations:", res.applied.join(", ")))
    .catch((err) => {
      console.error("Migration failed:", err instanceof Error ? err.message : String(err));
      process.exit(1);
    });
}

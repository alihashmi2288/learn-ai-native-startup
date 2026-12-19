// Transaction-scoped RLS helper for ScopePilot's Step 5 toolkit.
// In Step 5 ONLY, /rows reads x-test-company-id to test the database wall.
// From Step 20 onward, companyId MUST ALWAYS come from verified sign-in — never a header or input.

export type NoteRow = {
  id: number;
  company_id: string;
  body: string;
};

export type TenantQueryOptions = {
  companyId: string | null;
  filterCompanyId?: string;
};

export type TenantStore = {
  queryNotes: (options: TenantQueryOptions) => Promise<NoteRow[]>;
};

// Mirrors Postgres RLS policy:
//   USING (company_id = NULLIF(current_setting('app.company_id', true), ''))
// Used by offline tests so we can toggle forceRls to prove tests fail first when unforced.
export function createInMemoryRlsStore(
  seedRows: NoteRow[],
  config: { forceRls: boolean },
): TenantStore {
  return {
    async queryNotes({ companyId, filterCompanyId }: TenantQueryOptions): Promise<NoteRow[]> {
      const activeTenant = companyId && companyId.trim().length > 0 ? companyId.trim() : null;

      return seedRows.filter((row) => {
        if (config.forceRls) {
          // Forced RLS: no active tenant => NULL => matches zero rows.
          if (activeTenant === null) return false;
          if (row.company_id !== activeTenant) return false;
        }
        if (filterCompanyId !== undefined && row.company_id !== filterCompanyId) {
          return false;
        }
        return true;
      });
    },
  };
}

// Builds the exact parameterized SQL statements executed inside one Postgres transaction.
export function buildRlsTransactionSql(filterCompanyId?: string): {
  setTenantSql: string;
  selectNotesSql: string;
  selectParams: string[];
} {
  return {
    // Third argument `true` scopes app.company_id to the current transaction only.
    setTenantSql: "SELECT set_config('app.company_id', $1, true)",
    selectNotesSql: filterCompanyId
      ? "SELECT id, company_id, body FROM notes WHERE company_id = $1 ORDER BY id"
      : "SELECT id, company_id, body FROM notes ORDER BY id",
    selectParams: filterCompanyId ? [filterCompanyId] : [],
  };
}

// Deterministic Durable Object name builder — one isolated counter per company.
export function counterObjectName(companyId: string): string {
  const clean = companyId.trim();
  if (!clean) {
    throw new Error("companyId must not be empty");
  }
  return `company:${clean}`;
}

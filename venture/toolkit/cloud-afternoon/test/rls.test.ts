// Step 5 isolation tests: prove tenant walls hold when forced RLS is enabled,
// and prove the same assertions FAIL if FORCE ROW LEVEL SECURITY is turned off.
import { describe, expect, it } from "vitest";
import {
  buildRlsTransactionSql,
  counterObjectName,
  createInMemoryRlsStore,
  type NoteRow,
} from "../src/rls.ts";

const SEED_ROWS: NoteRow[] = [
  { id: 1, company_id: "company-a", body: "Company A: 5-page Next.js site in USD" },
  { id: 2, company_id: "company-a", body: "Company A: max 2 revision rounds" },
  { id: 3, company_id: "company-b", body: "Company B: AED e-commerce storefront" },
];

describe("ScopePilot Step 5 tenant isolation (forced RLS)", () => {
  it("1. query as company-a returns only company-a rows", async () => {
    const store = createInMemoryRlsStore(SEED_ROWS, { forceRls: true });
    const rows = await store.queryNotes({ companyId: "company-a" });

    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.company_id === "company-a")).toBe(true);
  });

  it("2. query as company-a filtering for company-b returns nothing", async () => {
    const store = createInMemoryRlsStore(SEED_ROWS, { forceRls: true });
    const rows = await store.queryNotes({
      companyId: "company-a",
      filterCompanyId: "company-b",
    });

    expect(rows).toEqual([]);
  });

  it("3. query with no company set returns nothing, not everything", async () => {
    const store = createInMemoryRlsStore(SEED_ROWS, { forceRls: true });
    const rows = await store.queryNotes({ companyId: null });
    const emptyRows = await store.queryNotes({ companyId: "" });

    expect(rows).toEqual([]);
    expect(emptyRows).toEqual([]);
  });

  it("4. leaks rows when FORCE ROW LEVEL SECURITY is disabled (proves wall matters)", async () => {
    const unforcedStore = createInMemoryRlsStore(SEED_ROWS, { forceRls: false });

    const crossTenant = await unforcedStore.queryNotes({
      companyId: "company-a",
      filterCompanyId: "company-b",
    });
    const unsetTenant = await unforcedStore.queryNotes({ companyId: null });

    expect(crossTenant).toHaveLength(1);
    expect(unsetTenant).toHaveLength(3);
  });

  it("5. scopes app.company_id locally to the transaction and isolates DO names", () => {
    const plan = buildRlsTransactionSql("company-b");
    expect(plan.setTenantSql).toContain("set_config('app.company_id', $1, true)");
    expect(plan.selectParams).toEqual(["company-b"]);

    expect(counterObjectName("company-a")).toBe("company:company-a");
    expect(counterObjectName("company-b")).toBe("company:company-b");
    expect(counterObjectName("company-a")).not.toBe(counterObjectName("company-b"));
  });
});

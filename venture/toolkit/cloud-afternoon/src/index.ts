// ScopePilot Step 5 Toolkit Worker (`scopepilot-toolkit`).
// Three routes:
//   GET /hello             -> health check
//   GET /count/<company>   -> increments a SQLite-backed Durable Object named "company:<company>"
//   GET /rows              -> reads Neon `notes` inside a transaction with forced RLS
//
// NOTE: Reading companyId from `x-test-company-id` is ONLY for this Step 5 toolkit exercise.
// From Step 20 onward, companyId ALWAYS comes from the verified Better Auth session.
import { buildRlsTransactionSql, counterObjectName } from "./rls.ts";

export interface DurableObjectStubLike {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface DurableObjectNamespaceLike {
  idFromName(name: string): unknown;
  get(id: unknown): DurableObjectStubLike;
}

export interface DurableObjectStorageLike {
  get<T>(key: string): Promise<T | undefined>;
  put(key: string, value: unknown): Promise<void>;
}

export interface Env {
  DATABASE_URL?: string;
  COMPANY_COUNTER: DurableObjectNamespaceLike;
}

// One Durable Object per company: its name ("company:<company>") decides whose state it holds.
export class CompanyCounter {
  private readonly storage: DurableObjectStorageLike;

  constructor(state: { storage: DurableObjectStorageLike }) {
    this.storage = state.storage;
  }

  async fetch(): Promise<Response> {
    const current = (await this.storage.get<number>("count")) ?? 0;
    const next = current + 1;
    await this.storage.put("count", next);
    return Response.json({ count: next });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/hello") {
      return Response.json({
        ok: true,
        service: "scopepilot-toolkit",
        message: "ScopePilot Worker is running.",
      });
    }

    if (url.pathname.startsWith("/count/")) {
      const company = decodeURIComponent(url.pathname.slice("/count/".length)).trim();
      if (!company) {
        return Response.json({ error: "Missing company name in /count/<company>" }, { status: 400 });
      }
      const objectName = counterObjectName(company);
      const id = env.COMPANY_COUNTER.idFromName(objectName);
      const stub = env.COMPANY_COUNTER.get(id);
      const doResponse = await stub.fetch(request);
      const body = (await doResponse.json()) as { count: number };
      return Response.json({ company, objectName, count: body.count });
    }

    if (url.pathname === "/rows") {
      // Toolkit-only test header. From Step 20 on, company comes ONLY from verified sign-in.
      const companyId = request.headers.get("x-test-company-id")?.trim() ?? "";
      const filterCompanyId = url.searchParams.get("company_id")?.trim() || undefined;
      const plan = buildRlsTransactionSql(filterCompanyId);

      if (!env.DATABASE_URL) {
        return Response.json(
          {
            error: "DATABASE_URL is not configured. Copy .dev.vars.example to .dev.vars for local dev or set Worker secret DATABASE_URL.",
            transactionPlan: plan,
          },
          { status: 503 },
        );
      }

      // Uses Neon serverless driver once installed during live deploy (Step 5 instruction 4).
      // Execute BEGIN -> set_config('app.company_id', companyId, true) -> SELECT -> COMMIT.
      return Response.json({
        companyId: companyId || null,
        filterCompanyId: filterCompanyId ?? null,
        rlsNote:
          "Connect @neondatabase/serverless Pool here during live deploy to execute transactionPlan inside a single transaction as scopepilot_app (NOBYPASSRLS).",
        transactionPlan: plan,
      });
    }

    return Response.json({ error: "Not found" }, { status: 404 });
  },
};

import { FakeProposalAdapter } from "./adapters/fake.js";
import { NativeNeonProposalAdapter, type NeonSqlExecutor } from "./adapters/native-neon.js";
import type { ProposalPort } from "./types.js";

export interface CompanyAdapterSettings {
  readonly adapter: "native-neon" | "fake";
}

/**
 * Adapter selection always comes from company settings, never from tool input.
 */
export function resolveProposalPort(
  settings: CompanyAdapterSettings,
  deps: { neonExecutor?: NeonSqlExecutor; fakeAdapter?: FakeProposalAdapter }
): ProposalPort {
  if (settings.adapter === "fake") {
    return deps.fakeAdapter ?? new FakeProposalAdapter();
  }
  if (!deps.neonExecutor) {
    throw new Error("NEON_EXECUTOR_REQUIRED: native-neon adapter requires a configured SQL executor");
  }
  return new NativeNeonProposalAdapter(deps.neonExecutor);
}

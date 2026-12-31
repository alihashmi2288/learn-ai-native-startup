// Typed Cloudflare CLI (`cf`) config for ScopeBrim's single Worker codebase.
// Pure Web Standards runtime on compatibility date 2026-12-31 with logs & traces enabled.
export default {
  name: "scopebrim-staging",
  main: "src/index.ts",
  compatibilityDate: "2026-12-31",
  observability: {
    enabled: true,
    logs: { enabled: true },
    traces: { enabled: true },
  },
  triggers: {
    crons: ["0 8 * * 1"],
  },
  exports: {
    ScopeBrimWorkerDO: {
      type: "durableObject",
      storage: "sqlite",
    },
  },
} as const;

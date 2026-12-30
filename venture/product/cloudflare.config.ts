// Typed Cloudflare CLI (`cf`) config for ScopeBrim's single Worker codebase.
// Compatibility date updated to 2026-12-30 (zero nodejs_compat flag; observability enabled).
export default {
  name: "scopebrim-staging",
  main: "src/index.ts",
  compatibilityDate: "2026-12-30",
  observability: {
    enabled: true,
    logs: { enabled: true },
    traces: { enabled: true },
  },
  exports: {
    ScopeBrimWorkerDO: {
      type: "durableObject",
      storage: "sqlite",
    },
  },
} as const;

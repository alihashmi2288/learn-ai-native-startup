// Typed Cloudflare CLI (`cf`) config for ScopeBrim's single Worker codebase.
// Compatibility date set to today in UTC (2026-12-19).
export default {
  name: "scopebrim-staging",
  main: "src/index.ts",
  compatibilityDate: "2026-12-19",
  exports: {
    ScopeBrimWorkerDO: {
      type: "durableObject",
      storage: "sqlite",
    },
  },
} as const;

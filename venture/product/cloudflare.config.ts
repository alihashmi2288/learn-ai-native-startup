// Typed Cloudflare CLI (`cf`) config for ScopePilot's single Worker codebase.
// Compatibility date set to today in UTC (2026-12-19).
export default {
  name: "scopepilot-staging",
  main: "src/index.ts",
  compatibilityDate: "2026-12-19",
  exports: {
    ScopePilotWorkerDO: {
      type: "durableObject",
      storage: "sqlite",
    },
  },
} as const;

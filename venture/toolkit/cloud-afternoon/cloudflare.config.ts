// Typed Cloudflare CLI (`cf`) config for ScopeBrim's Step 5 toolkit Worker.
// Compatibility date set to today in UTC (2026-12-19).
export default {
  name: "scopebrim-toolkit",
  main: "src/index.ts",
  compatibilityDate: "2026-12-19",
  exports: {
    CompanyCounter: {
      type: "durableObject",
      storage: "sqlite",
    },
  },
} as const;

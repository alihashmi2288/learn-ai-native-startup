// Typed Cloudflare CLI (`cf`) config for ScopePilot's Step 5 toolkit Worker.
// Compatibility date set to today in UTC (2026-12-19).
export default {
  name: "scopepilot-toolkit",
  main: "src/index.ts",
  compatibilityDate: "2026-12-19",
  exports: {
    CompanyCounter: {
      type: "durableObject",
      storage: "sqlite",
    },
  },
} as const;

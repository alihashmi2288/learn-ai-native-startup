/**
 * Step 42 — Scheduled Weekly Metrics Brief (Monday 08:00 UTC / 13:00 PKT Cron Trigger — [PENDING live Cron deploy]).
 *
 * Hard rules:
 *   - Built from aggregated usage, contribution, and funnel metrics.
 *   - Excludes synthetic/test rows (`isSynthetic: true`) so test fixtures never pollute real briefs (Step 25).
 *   - ZERO customer names or personal details ever appear in the brief.
 *   - Highlights the single number that moved most + any threshold breach.
 */

export interface WeeklyMetricPoint {
  readonly label: string;
  readonly current: number;
  readonly previous: number;
  readonly unit: "count" | "usd" | "pct" | "min";
  readonly isSynthetic?: boolean;
  readonly thresholdAlert?: { readonly direction: "above" | "below"; readonly limit: number; readonly message: string };
}

export interface WeeklyBriefOutput {
  readonly periodLabel: string;
  readonly generatedAt: string;
  readonly biggestMover: { readonly label: string; readonly delta: number; readonly deltaPct: number | null } | null;
  readonly alerts: readonly string[];
  readonly markdown: string;
}

export function buildWeeklyMetricsBrief(
  periodLabel: string,
  metrics: readonly WeeklyMetricPoint[],
  generatedAt = new Date().toISOString()
): WeeklyBriefOutput {
  const alerts: string[] = [];
  let biggestMover: WeeklyBriefOutput["biggestMover"] = null;
  let bestMagnitude = -1;

  const lines: string[] = [`# ScopeBrim Weekly Brief — ${periodLabel}`, `Generated: ${generatedAt}`, "", "| Metric | Current | Previous | Delta |", "| --- | --- | --- | --- |"];

  for (const m of metrics) {
    if (m.isSynthetic) continue; // Step 25 hygiene: never mix test/synthetic fixtures into live briefs
    const delta = Math.round((m.current - m.previous) * 100) / 100;
    const deltaPct = m.previous !== 0 ? Math.round(((m.current - m.previous) / Math.abs(m.previous)) * 1000) / 10 : null;
    const magnitude = deltaPct !== null ? Math.abs(deltaPct) : Math.abs(delta);

    if (magnitude > bestMagnitude && delta !== 0) {
      bestMagnitude = magnitude;
      biggestMover = { label: m.label, delta, deltaPct };
    }

    if (m.thresholdAlert) {
      const breached =
        m.thresholdAlert.direction === "above"
          ? m.current > m.thresholdAlert.limit
          : m.current < m.thresholdAlert.limit;
      if (breached) {
        alerts.push(`ALERT (${m.label}): ${m.thresholdAlert.message}`);
      }
    }

    const fmt = (v: number) => (m.unit === "usd" ? `$${v.toFixed(2)}` : m.unit === "pct" ? `${v}%` : m.unit === "min" ? `${v}m` : `${v}`);
    lines.push(`| ${m.label} | ${fmt(m.current)} | ${fmt(m.previous)} | ${delta >= 0 ? "+" : ""}${delta} |`);
  }

  lines.push("");
  if (biggestMover) {
    lines.push(`**Biggest mover:** ${biggestMover.label} (${biggestMover.delta >= 0 ? "+" : ""}${biggestMover.delta}${biggestMover.deltaPct !== null ? ` / ${biggestMover.deltaPct}%` : ""})`);
  } else {
    lines.push("**Biggest mover:** None (no change vs. previous period — pre-launch baseline)");
  }

  lines.push("");
  lines.push(alerts.length > 0 ? `**Threshold Alerts (${alerts.length}):**\n${alerts.map((a) => `- ${a}`).join("\n")}` : "**Threshold Alerts:** None");

  return {
    periodLabel,
    generatedAt,
    biggestMover,
    alerts,
    markdown: lines.join("\n"),
  };
}

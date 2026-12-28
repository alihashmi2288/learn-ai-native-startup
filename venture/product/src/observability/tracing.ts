import { randomBytes } from "node:crypto";

/**
 * Step 35 — OpenTelemetry-Compatible Tracing & Zero-PII Structured Logs.
 * Ties every hop (`worker`, `durable_object`, `workflow`, `mcp_server`,
 * `ai_gateway`) together via one `correlationId` / `traceId`.
 *
 * Hard rule: NO raw customer content (brief text, emails, phones, tokens)
 * may ever enter log or span attributes. Only allowlisted ID/metric keys pass.
 */

export type HopComponent =
  | "worker"
  | "durable_object"
  | "workflow"
  | "mcp_server"
  | "ai_gateway";

const ALLOWED_ATTRIBUTE_KEYS = new Set([
  "company_id",
  "proposal_id",
  "job_id",
  "tool_name",
  "status",
  "duration_ms",
  "cost_usd_micro",
  "http_status",
  "attempt",
]);

export interface OTelSpanRecord {
  readonly traceId: string;
  readonly spanId: string;
  readonly correlationId: string;
  readonly component: HopComponent;
  readonly name: string;
  readonly startTimeMs: number;
  readonly endTimeMs: number;
  readonly durationMs: number;
  readonly status: "OK" | "ERROR";
  readonly attributes: Readonly<Record<string, string | number | boolean>>;
}

export class CorrelationTracer {
  private readonly spans: OTelSpanRecord[] = [];

  private newSpanId(): string {
    return randomBytes(8).toString("hex");
  }

  /** Strips every non-allowlisted attribute so customer text never leaks to logs. */
  private sanitizeAttributes(
    raw: Record<string, string | number | boolean>
  ): Record<string, string | number | boolean> {
    const clean: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (ALLOWED_ATTRIBUTE_KEYS.has(k)) {
        clean[k] = v;
      }
    }
    return clean;
  }

  recordSpan(input: {
    readonly correlationId: string;
    readonly traceId?: string;
    readonly component: HopComponent;
    readonly name: string;
    readonly startTimeMs: number;
    readonly endTimeMs: number;
    readonly status: "OK" | "ERROR";
    readonly attributes: Record<string, string | number | boolean>;
  }): OTelSpanRecord {
    const span: OTelSpanRecord = Object.freeze({
      traceId: input.traceId ?? input.correlationId.replace(/[^a-f0-9]/gi, "").padEnd(32, "0").slice(0, 32),
      spanId: this.newSpanId(),
      correlationId: input.correlationId,
      component: input.component,
      name: input.name,
      startTimeMs: input.startTimeMs,
      endTimeMs: input.endTimeMs,
      durationMs: Math.max(0, input.endTimeMs - input.startTimeMs),
      status: input.status,
      attributes: Object.freeze(this.sanitizeAttributes(input.attributes)),
    });
    this.spans.push(span);
    return span;
  }

  getTraceByCorrelationId(correlationId: string): readonly OTelSpanRecord[] {
    return this.spans.filter((s) => s.correlationId === correlationId);
  }

  allSpans(): readonly OTelSpanRecord[] {
    return this.spans;
  }
}

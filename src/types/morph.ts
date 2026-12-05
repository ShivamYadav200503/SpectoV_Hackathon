import { z } from "zod";

/**
 * Canonical layout modes supported by the WebMorph adaptive rendering engine.
 */
export const LAYOUT_MODES = [
  "overview-grid",
  "investigation-flow",
  "incident-war-room",
  "executive-brief",
  "accessibility-wizard",
] as const;

export const LayoutModeSchema = z.enum(LAYOUT_MODES);
export type LayoutMode = z.infer<typeof LayoutModeSchema>;

/**
 * Spatial density presets controlling padding, typography scale, and card chrome.
 */
export const DENSITY_MODES = ["compact", "comfortable", "spacious"] as const;

export const DensitySchema = z.enum(DENSITY_MODES);
export type DensityMode = z.infer<typeof DensitySchema>;

/**
 * Navigation shell topologies matched to the operator's task complexity.
 */
export const NAVIGATION_MODES = [
  "sidebar-full",
  "stage-stepper",
  "command-minimal",
] as const;

export const NavigationModeSchema = z.enum(NAVIGATION_MODES);
export type NavigationMode = z.infer<typeof NavigationModeSchema>;

/**
 * Lifecycle state of an intent-driven guided workflow stage.
 */
export const WORKFLOW_STAGE_STATUSES = ["active", "pending", "done"] as const;

export const WorkflowStageStatusSchema = z.enum(WORKFLOW_STAGE_STATUSES);
export type WorkflowStageStatus = z.infer<typeof WorkflowStageStatusSchema>;

/**
 * Render density/detail variant for each visible widget surface.
 */
export const WIDGET_VARIANTS = ["full", "compact", "expanded"] as const;

export const WidgetVariantSchema = z.enum(WIDGET_VARIANTS);
export type WidgetVariant = z.infer<typeof WidgetVariantSchema>;

/**
 * Urgency level for request context and the promoted primary CTA.
 */
export const ACTION_URGENCIES = ["normal", "high", "critical"] as const;

export const ActionUrgencySchema = z.enum(ACTION_URGENCIES);
export type ActionUrgency = z.infer<typeof ActionUrgencySchema>;

/**
 * Compiler engine identifier returned by /api/morph.
 */
export const COMPILER_ENGINES = ["gemini", "local-fallback"] as const;

export const CompilerEngineSchema = z.enum(COMPILER_ENGINES);
export type CompilerEngine = z.infer<typeof CompilerEngineSchema>;

/**
 * Schema for a sequential stage inside guided or war-room workflows.
 */
export const WorkflowStageSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  status: WorkflowStageStatusSchema,
  widgetIds: z.array(z.string().min(1)),
});

export type WorkflowStage = z.infer<typeof WorkflowStageSchema>;

/**
 * Schema for an active widget slot positioned in the morphed layout grid.
 */
export const VisibleWidgetSchema = z.object({
  id: z.string().min(1),
  priority: z.number().int().min(1).max(10),
  colSpan: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  variant: WidgetVariantSchema,
  reason: z.string().min(1),
});

export type VisibleWidget = z.infer<typeof VisibleWidgetSchema>;

/**
 * Schema for the single highest-leverage action surfaced for the active intent.
 */
export const PrimaryActionSchema = z.object({
  label: z.string().min(1),
  actionType: z.string().min(1),
  urgency: ActionUrgencySchema,
});

export type PrimaryAction = z.infer<typeof PrimaryActionSchema>;

/**
 * Strict contract produced by the Gemini Intent-to-Layout compiler (or fallback rules)
 * and consumed by the Framer Motion layout morphing orchestrator.
 */
export const LayoutBlueprintSchema = z.object({
  inferredIntent: z.string().min(1),
  confidence: z.number().min(0).max(1),
  layoutMode: LayoutModeSchema,
  density: DensitySchema,
  navigationMode: NavigationModeSchema,
  workflowStages: z.array(WorkflowStageSchema),
  visibleWidgets: z.array(VisibleWidgetSchema).min(1),
  hiddenWidgetIds: z.array(z.string().min(1)),
  primaryAction: PrimaryActionSchema,
  adaptationSummary: z.string().min(1),
});

export type LayoutBlueprint = z.infer<typeof LayoutBlueprintSchema>;

/**
 * Full 16-widget Fintech Payments Operations baseline plus the specialized guided wizard widget.
 */
export const OVERVIEW_WIDGET_IDS = [
  "revenue-kpi-strip",
  "critical-incident-banner",
  "one-click-failover-controls",
  "failed-transactions-table",
  "root-cause-diagnostics",
  "latency-telemetry-chart",
  "auth-rate-trend-chart",
  "correlated-log-stream",
  "affected-merchants-panel",
  "gateway-health-matrix",
  "resolution-playbooks",
  "failure-code-breakdown",
  "three-ds-challenge-monitor",
  "smart-retry-queue",
  "executive-impact-brief",
  "regional-corridor-heatmap",
] as const;

export const KNOWN_WIDGET_IDS = [
  ...OVERVIEW_WIDGET_IDS,
  "guided-remediation-wizard",
] as const;

export type KnownWidgetId = (typeof KNOWN_WIDGET_IDS)[number];

export interface WidgetCatalogEntry {
  id: KnownWidgetId;
  title: string;
  category:
    | "telemetry"
    | "transactions"
    | "diagnostics"
    | "merchants"
    | "remediation"
    | "executive"
    | "alerts";
  description: string;
  defaultColSpan: 1 | 2 | 3;
  supportedVariants: readonly WidgetVariant[];
}

export const WIDGET_CATALOG: Record<KnownWidgetId, WidgetCatalogEntry> = {
  "revenue-kpi-strip": {
    id: "revenue-kpi-strip",
    title: "Revenue & Auth Rate KPIs",
    category: "executive",
    description:
      "Real-time gross payment volume, authorization rate delta, and revenue at risk.",
    defaultColSpan: 3,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "critical-incident-banner": {
    id: "critical-incident-banner",
    title: "Critical Incident Alerts",
    category: "alerts",
    description:
      "Pinned live severity alerts highlighting INC-4821 blast radius and active SLA breaches.",
    defaultColSpan: 3,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "one-click-failover-controls": {
    id: "one-click-failover-controls",
    title: "One-Click Gateway Failover Controls",
    category: "remediation",
    description:
      "Immediate traffic drain, canary weight adjustment, and standby corridor promotion controls.",
    defaultColSpan: 2,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "failed-transactions-table": {
    id: "failed-transactions-table",
    title: "Failed Transactions Inspector",
    category: "transactions",
    description:
      "Filterable ledger of payment attempts with failure codes, gateway nodes, and trace links.",
    defaultColSpan: 2,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "root-cause-diagnostics": {
    id: "root-cause-diagnostics",
    title: "Root-Cause Telemetry",
    category: "diagnostics",
    description:
      "Clustered anomaly hypotheses correlating error spikes with upstream gateway nodes.",
    defaultColSpan: 1,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "latency-telemetry-chart": {
    id: "latency-telemetry-chart",
    title: "Gateway Latency Trends (p50/p95/p99)",
    category: "telemetry",
    description:
      "Time-series gateway latency curves tracking TLS pool saturation inflection.",
    defaultColSpan: 2,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "auth-rate-trend-chart": {
    id: "auth-rate-trend-chart",
    title: "Authorization & Revenue Recovery Trend",
    category: "executive",
    description:
      "Time-series authorization rate and hourly payment volume recovery trajectory.",
    defaultColSpan: 2,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "correlated-log-stream": {
    id: "correlated-log-stream",
    title: "Correlated System Events & Logs",
    category: "diagnostics",
    description:
      "Structured span and gateway logs cross-linked by traceId and transactionId.",
    defaultColSpan: 2,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "affected-merchants-panel": {
    id: "affected-merchants-panel",
    title: "Affected Merchants & SLA Risk",
    category: "merchants",
    description:
      "Merchant-level GMV exposure, authorization drops, and SLA breach indicators.",
    defaultColSpan: 1,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "gateway-health-matrix": {
    id: "gateway-health-matrix",
    title: "Acquirer & Gateway Node Health",
    category: "telemetry",
    description:
      "Live node health, circuit-breaker state, capacity headroom, and error rate per acquirer.",
    defaultColSpan: 1,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "resolution-playbooks": {
    id: "resolution-playbooks",
    title: "Resolution Playbooks",
    category: "remediation",
    description:
      "Step-by-step automated failover, 3DS TRA bypass, and smart-retry runbooks.",
    defaultColSpan: 1,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "failure-code-breakdown": {
    id: "failure-code-breakdown",
    title: "Failure Code Distribution",
    category: "transactions",
    description:
      "Proportional split across GATEWAY_TIMEOUT, 3DS_AUTH_FAILED, ISSUER_UNAVAILABLE, and INSUFFICIENT_FUNDS.",
    defaultColSpan: 1,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "three-ds-challenge-monitor": {
    id: "three-ds-challenge-monitor",
    title: "3DS2 SCA & ACS Challenge Monitor",
    category: "diagnostics",
    description:
      "Tracks PSD2 3DS2 challenge completion, ACS timeouts, and TRA exemption eligibility.",
    defaultColSpan: 1,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "smart-retry-queue": {
    id: "smart-retry-queue",
    title: "Smart-Retry & Recovery Queue",
    category: "remediation",
    description:
      "Monitors retry-eligible PENDING_RETRY and 504 payment intents ready for replay.",
    defaultColSpan: 1,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "executive-impact-brief": {
    id: "executive-impact-brief",
    title: "Executive Financial Impact & Export",
    category: "executive",
    description:
      "Board-ready financial exposure summary with CSV/PDF/JSON brief export controls.",
    defaultColSpan: 2,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "regional-corridor-heatmap": {
    id: "regional-corridor-heatmap",
    title: "Regional Corridor Performance",
    category: "telemetry",
    description:
      "Cross-corridor auth rate comparison across EU-West, EU-Central, UK, and US-East.",
    defaultColSpan: 1,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "guided-remediation-wizard": {
    id: "guided-remediation-wizard",
    title: "Guided Step-by-Step Resolution",
    category: "remediation",
    description:
      "High-contrast, low-cognitive-load wizard walking through one clear action at a time.",
    defaultColSpan: 3,
    supportedVariants: ["full", "expanded"],
  },
};

/**
 * Gemini-compatible JSON Schema representation of LayoutBlueprintSchema.
 * Restricted strictly to JSON Schema keywords supported by @google/genai responseJsonSchema.
 */
export const LAYOUT_BLUEPRINT_JSON_SCHEMA = {
  type: "object",
  properties: {
    inferredIntent: {
      type: "string",
      description: "Short human-readable label describing the operator intent.",
    },
    confidence: {
      type: "number",
      minimum: 0,
      maximum: 1,
      description: "Confidence score between 0 and 1.",
    },
    layoutMode: {
      type: "string",
      enum: [...LAYOUT_MODES],
    },
    density: {
      type: "string",
      enum: [...DENSITY_MODES],
    },
    navigationMode: {
      type: "string",
      enum: [...NAVIGATION_MODES],
    },
    workflowStages: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          label: { type: "string" },
          status: {
            type: "string",
            enum: [...WORKFLOW_STAGE_STATUSES],
          },
          widgetIds: {
            type: "array",
            items: { type: "string" },
          },
        },
        required: ["id", "label", "status", "widgetIds"],
        additionalProperties: false,
      },
    },
    visibleWidgets: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        properties: {
          id: {
            type: "string",
            enum: [...KNOWN_WIDGET_IDS],
          },
          priority: {
            type: "integer",
            minimum: 1,
            maximum: 10,
          },
          colSpan: {
            type: "integer",
            enum: [1, 2, 3],
          },
          variant: {
            type: "string",
            enum: [...WIDGET_VARIANTS],
          },
          reason: { type: "string" },
        },
        required: ["id", "priority", "colSpan", "variant", "reason"],
        additionalProperties: false,
      },
    },
    hiddenWidgetIds: {
      type: "array",
      items: {
        type: "string",
        enum: [...KNOWN_WIDGET_IDS],
      },
    },
    primaryAction: {
      type: "object",
      properties: {
        label: { type: "string" },
        actionType: { type: "string" },
        urgency: {
          type: "string",
          enum: [...ACTION_URGENCIES],
        },
      },
      required: ["label", "actionType", "urgency"],
      additionalProperties: false,
    },
    adaptationSummary: {
      type: "string",
      description: "Plain-English explanation of why the UI restructured.",
    },
  },
  required: [
    "inferredIntent",
    "confidence",
    "layoutMode",
    "density",
    "navigationMode",
    "workflowStages",
    "visibleWidgets",
    "hiddenWidgetIds",
    "primaryAction",
    "adaptationSummary",
  ],
  additionalProperties: false,
} as const;

/**
 * Device viewport metadata sent by the client during intent compilation.
 */
export const DeviceContextSchema = z.object({
  viewportWidth: z.number().positive().max(10000).default(1440),
  isMobile: z.boolean().default(false),
});

export type DeviceContext = z.infer<typeof DeviceContextSchema>;

/**
 * Learned user adaptation preferences persisted across sessions.
 */
export const IntentHistoryEntrySchema = z.object({
  timestamp: z.string(),
  prompt: z.string(),
  inferredIntent: z.string(),
  layoutMode: LayoutModeSchema,
  engine: CompilerEngineSchema,
});

export type IntentHistoryEntry = z.infer<typeof IntentHistoryEntrySchema>;

export const UserPreferencesSchema = z.object({
  pinnedWidgetIds: z.array(z.string().min(1)).default([]),
  dismissedWidgetIds: z.array(z.string().min(1)).default([]),
  downvotedWidgetIds: z.array(z.string().min(1)).default([]),
  preferredDensity: DensitySchema.nullable().default(null),
  preferredLayoutMode: LayoutModeSchema.nullable().default(null),
  preferredNavigationMode: NavigationModeSchema.nullable().default(null),
  widgetFeedbackScores: z.record(z.string(), z.number()).default({}),
  layoutFeedbackScores: z.record(z.string(), z.number()).default({}),
  intentHistory: z.array(IntentHistoryEntrySchema).default([]),
  updatedAt: z.string().optional(),
});

export type UserPreferences = z.infer<typeof UserPreferencesSchema>;

/**
 * Request payload accepted by POST /api/morph.
 */
export const MorphCompileRequestSchema = z.object({
  prompt: z.string().trim().max(500).default(""),
  deviceContext: DeviceContextSchema.optional().default({
    viewportWidth: 1440,
    isMobile: false,
  }),
  urgencyLevel: ActionUrgencySchema.optional().default("normal"),
  accessibilityMode: z.boolean().optional().default(false),
  userPreferences: UserPreferencesSchema.partial().optional(),
});

export type MorphCompileRequest = z.infer<typeof MorphCompileRequestSchema>;

/**
 * Validated compiler response returned by POST /api/morph.
 */
export const MorphCompileResponseSchema = z.object({
  blueprint: LayoutBlueprintSchema,
  engine: CompilerEngineSchema,
  fallbackReason: z.string().nullable(),
  compiledAt: z.string(),
  latencyMs: z.number().nonnegative(),
  adaptationProfile: UserPreferencesSchema,
});

export type MorphCompileResponse = z.infer<typeof MorphCompileResponseSchema>;

export type BlueprintValidationResult =
  | { ok: true; data: LayoutBlueprint }
  | { ok: false; error: string };

/**
 * Safely validates arbitrary JSON (e.g., from LLM structured output) against LayoutBlueprintSchema.
 */
export function parseLayoutBlueprint(input: unknown): BlueprintValidationResult {
  const result = LayoutBlueprintSchema.safeParse(input);
  if (result.success) {
    return { ok: true, data: result.data };
  }

  const issueSummary = result.error.issues
    .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`)
    .join("; ");

  return { ok: false, error: issueSummary };
}

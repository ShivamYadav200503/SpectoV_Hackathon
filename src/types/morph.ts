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
 * Urgency level for the promoted primary CTA in the morphed workspace.
 */
export const ACTION_URGENCIES = ["normal", "high", "critical"] as const;

export const ActionUrgencySchema = z.enum(ACTION_URGENCIES);
export type ActionUrgency = z.infer<typeof ActionUrgencySchema>;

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
 * Canonical registry of Fintech Payments Operations widget identifiers.
 * Kept alongside string-typed LayoutBlueprint fields for grounding LLM outputs
 * and mapping widgets cleanly in the UI registry.
 */
export const KNOWN_WIDGET_IDS = [
  "revenue-kpi-strip",
  "failed-transactions-table",
  "root-cause-diagnostics",
  "latency-telemetry-chart",
  "correlated-log-stream",
  "affected-merchants-panel",
  "resolution-playbooks",
  "executive-impact-brief",
  "guided-remediation-wizard",
] as const;

export type KnownWidgetId = (typeof KNOWN_WIDGET_IDS)[number];

export interface WidgetCatalogEntry {
  id: KnownWidgetId;
  title: string;
  category: "telemetry" | "transactions" | "diagnostics" | "merchants" | "remediation" | "executive";
  description: string;
  defaultColSpan: 1 | 2 | 3;
  supportedVariants: readonly WidgetVariant[];
}

export const WIDGET_CATALOG: Record<KnownWidgetId, WidgetCatalogEntry> = {
  "revenue-kpi-strip": {
    id: "revenue-kpi-strip",
    title: "Revenue & Auth Rate KPIs",
    category: "executive",
    description: "Real-time gross payment volume, authorization rate delta, and revenue at risk.",
    defaultColSpan: 3,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "failed-transactions-table": {
    id: "failed-transactions-table",
    title: "Failed Transactions Inspector",
    category: "transactions",
    description: "Filterable ledger of payment attempts with failure codes, gateway nodes, and trace links.",
    defaultColSpan: 2,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "root-cause-diagnostics": {
    id: "root-cause-diagnostics",
    title: "Root-Cause Telemetry",
    category: "diagnostics",
    description: "Clustered anomaly hypotheses correlating error spikes with upstream gateway nodes.",
    defaultColSpan: 1,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "latency-telemetry-chart": {
    id: "latency-telemetry-chart",
    title: "Gateway Latency & Error Trends",
    category: "telemetry",
    description: "Time-series p50/p95/p99 latency curves alongside failure code breakdown.",
    defaultColSpan: 2,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "correlated-log-stream": {
    id: "correlated-log-stream",
    title: "Correlated System Events & Logs",
    category: "diagnostics",
    description: "Structured span and gateway logs cross-linked by traceId and transactionId.",
    defaultColSpan: 2,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "affected-merchants-panel": {
    id: "affected-merchants-panel",
    title: "Affected Merchants & SLA Risk",
    category: "merchants",
    description: "Merchant-level GMV exposure, authorization drops, and SLA breach indicators.",
    defaultColSpan: 1,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "resolution-playbooks": {
    id: "resolution-playbooks",
    title: "Resolution Playbooks",
    category: "remediation",
    description: "Step-by-step automated failover, 3DS bypass, and smart-retry runbooks.",
    defaultColSpan: 1,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "executive-impact-brief": {
    id: "executive-impact-brief",
    title: "Executive Financial Impact Brief",
    category: "executive",
    description: "Board-ready summary of net revenue exposure, recovery ETA, and merchant impact.",
    defaultColSpan: 2,
    supportedVariants: ["compact", "full", "expanded"],
  },
  "guided-remediation-wizard": {
    id: "guided-remediation-wizard",
    title: "Guided Step-by-Step Resolution",
    category: "remediation",
    description: "High-contrast, low-cognitive-load wizard walking through one action at a time.",
    defaultColSpan: 3,
    supportedVariants: ["full", "expanded"],
  },
};

/**
 * Request payload for the intent-to-layout compiler endpoint.
 */
export const MorphCompileRequestSchema = z.object({
  intent: z.string().trim().min(1).max(500),
  activeFailureCode: z.string().optional(),
  activeMerchantId: z.string().optional(),
  preferAccessibility: z.boolean().optional(),
});

export type MorphCompileRequest = z.infer<typeof MorphCompileRequestSchema>;

/**
 * Validated compiler response returned to the client workspace.
 */
export const MorphCompileResponseSchema = z.object({
  blueprint: LayoutBlueprintSchema,
  compilerSource: z.enum(["gemini", "deterministic-fallback"]),
  compiledAt: z.string(),
  latencyMs: z.number().nonnegative(),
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

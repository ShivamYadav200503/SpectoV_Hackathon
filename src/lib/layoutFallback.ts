import {
  ActionUrgency,
  DeviceContext,
  KNOWN_WIDGET_IDS,
  KnownWidgetId,
  LayoutBlueprint,
  LayoutBlueprintSchema,
  LayoutMode,
  OVERVIEW_WIDGET_IDS,
  VisibleWidget,
} from "@/types/morph";

export interface FallbackCompileInput {
  prompt?: string;
  deviceContext?: Partial<DeviceContext>;
  urgencyLevel?: ActionUrgency;
  accessibilityMode?: boolean;
}

type IntentRuleKey = LayoutMode;

const ALL_KNOWN_WIDGET_SET = new Set<string>(KNOWN_WIDGET_IDS);

function computeHiddenWidgets(visible: VisibleWidget[]): string[] {
  const visibleIds = new Set(visible.map((widget) => widget.id));
  return KNOWN_WIDGET_IDS.filter((id) => !visibleIds.has(id));
}

function normalizeDeviceContext(
  deviceContext?: Partial<DeviceContext>
): DeviceContext {
  const viewportWidth =
    typeof deviceContext?.viewportWidth === "number" &&
    deviceContext.viewportWidth > 0
      ? deviceContext.viewportWidth
      : 1440;
  const isMobile =
    typeof deviceContext?.isMobile === "boolean"
      ? deviceContext.isMobile
      : viewportWidth < 768;
  return { viewportWidth, isMobile };
}

/**
 * Deterministic keyword scoring for mapping arbitrary user prompts to one of 5 core intent modes.
 */
function detectIntentMode(
  prompt: string,
  urgencyLevel: ActionUrgency,
  accessibilityMode: boolean
): { mode: IntentRuleKey; confidence: number; matchedSignals: string[] } {
  const normalized = prompt.trim().toLowerCase();

  if (accessibilityMode) {
    return {
      mode: "accessibility-wizard",
      confidence: 0.98,
      matchedSignals: ["accessibilityMode=true"],
    };
  }

  const rulePatterns: Array<{
    mode: IntentRuleKey;
    keywords: string[];
    baseConfidence: number;
  }> = [
    {
      mode: "accessibility-wizard",
      keywords: [
        "accessibility",
        "accessible",
        "simplified",
        "simplify",
        "focus mode",
        "wizard",
        "step by step",
        "step-by-step",
        "easy mode",
        "large text",
        "high contrast",
        "screen reader",
        "reduce clutter",
        "minimalist",
      ],
      baseConfidence: 0.95,
    },
    {
      mode: "incident-war-room",
      keywords: [
        "outage",
        "war room",
        "war-room",
        "emergency",
        "high urgency",
        "critical",
        "sev1",
        "sev-1",
        "p0",
        "down",
        "failover",
        "circuit breaker",
        "mitigate",
        "tls",
        "saturation",
      ],
      baseConfidence: 0.95,
    },
    {
      mode: "investigation-flow",
      keywords: [
        "investigate",
        "investigation",
        "investigation flow",
        "failed transaction",
        "failed transactions",
        "failure",
        "failures",
        "root cause",
        "debug",
        "diagnose",
        "trace",
        "logs",
        "events",
        "why",
        "504",
        "timeout",
        "3ds",
        "decline",
        "declines",
      ],
      baseConfidence: 0.94,
    },
    {
      mode: "executive-brief",
      keywords: [
        "executive",
        "revenue",
        "summary",
        "board",
        "cfo",
        "ceo",
        "kpi",
        "financial",
        "gmv",
        "export",
        "brief",
        "report",
        "impact",
        "sla risk",
      ],
      baseConfidence: 0.93,
    },
    {
      mode: "overview-grid",
      keywords: [
        "overview",
        "full operations",
        "all widgets",
        "reset",
        "dashboard",
        "default",
        "show everything",
        "full view",
      ],
      baseConfidence: 0.92,
    },
  ];

  let bestMatch: {
    mode: IntentRuleKey;
    score: number;
    confidence: number;
    matchedSignals: string[];
  } = {
    mode: "overview-grid",
    score: 0,
    confidence: normalized.length === 0 ? 0.95 : 0.78,
    matchedSignals: normalized.length === 0 ? ["default-overview"] : [],
  };

  for (const rule of rulePatterns) {
    const hits = rule.keywords.filter((kw) => normalized.includes(kw));
    if (hits.length > bestMatch.score) {
      bestMatch = {
        mode: rule.mode,
        score: hits.length,
        confidence: Math.min(0.98, rule.baseConfidence + (hits.length - 1) * 0.01),
        matchedSignals: hits,
      };
    }
  }

  // If the prompt did not explicitly request another layout and urgency is critical,
  // elevate into the Incident War Room automatically.
  if (
    urgencyLevel === "critical" &&
    bestMatch.mode === "overview-grid" &&
    bestMatch.score === 0
  ) {
    return {
      mode: "incident-war-room",
      confidence: 0.92,
      matchedSignals: ["urgencyLevel=critical"],
    };
  }

  return {
    mode: bestMatch.mode,
    confidence: bestMatch.confidence,
    matchedSignals: bestMatch.matchedSignals,
  };
}

function buildOverviewBlueprint(urgencyLevel: ActionUrgency): LayoutBlueprint {
  const overviewSpec: Array<{
    id: KnownWidgetId;
    priority: number;
    colSpan: 1 | 2 | 3;
    variant: "full" | "compact" | "expanded";
    reason: string;
  }> = [
    {
      id: "critical-incident-banner",
      priority: 10,
      colSpan: 3,
      variant: "full",
      reason: "Highlights active INC-4821 degradation across EU-West payment corridors.",
    },
    {
      id: "revenue-kpi-strip",
      priority: 9,
      colSpan: 3,
      variant: "full",
      reason: "Baseline global payment volume, auth rate delta, and revenue at risk.",
    },
    {
      id: "failed-transactions-table",
      priority: 8,
      colSpan: 2,
      variant: "full",
      reason: "Live stream of recent FAILED and PENDING_RETRY checkout attempts.",
    },
    {
      id: "root-cause-diagnostics",
      priority: 8,
      colSpan: 1,
      variant: "full",
      reason: "Correlates GATEWAY_TIMEOUT and 3DS_AUTH_FAILED clusters to infrastructure causes.",
    },
    {
      id: "latency-telemetry-chart",
      priority: 7,
      colSpan: 2,
      variant: "full",
      reason: "Tracks p50/p95/p99 latency spike since 17:20 UTC on fra-edge-04.",
    },
    {
      id: "affected-merchants-panel",
      priority: 7,
      colSpan: 1,
      variant: "full",
      reason: "Ranks merchants by GMV exposure and SLA threshold breach status.",
    },
    {
      id: "one-click-failover-controls",
      priority: 6,
      colSpan: 1,
      variant: "compact",
      reason: "Provides rapid traffic-drain controls for degraded acquirer nodes.",
    },
    {
      id: "gateway-health-matrix",
      priority: 6,
      colSpan: 1,
      variant: "compact",
      reason: "Displays circuit-breaker state and headroom across all 4 gateways.",
    },
    {
      id: "failure-code-breakdown",
      priority: 6,
      colSpan: 1,
      variant: "compact",
      reason: "Separates infra timeouts from customer INSUFFICIENT_FUNDS declines.",
    },
    {
      id: "correlated-log-stream",
      priority: 5,
      colSpan: 2,
      variant: "compact",
      reason: "Surfaces trace-linked egress TLS and 3DS2 orchestrator event logs.",
    },
    {
      id: "resolution-playbooks",
      priority: 5,
      colSpan: 1,
      variant: "compact",
      reason: "Lists runnable remediation playbooks and estimated recovery yield.",
    },
    {
      id: "auth-rate-trend-chart",
      priority: 4,
      colSpan: 2,
      variant: "compact",
      reason: "Visualizes authorization drop from 97.3% baseline to 83.4% current.",
    },
    {
      id: "three-ds-challenge-monitor",
      priority: 4,
      colSpan: 1,
      variant: "compact",
      reason: "Monitors EuroBank & Nordea ACS challenge timeouts and TRA eligibility.",
    },
    {
      id: "smart-retry-queue",
      priority: 3,
      colSpan: 1,
      variant: "compact",
      reason: "Tracks 381 retry-eligible intents queued for off-peak or failover replay.",
    },
    {
      id: "executive-impact-brief",
      priority: 3,
      colSpan: 1,
      variant: "compact",
      reason: "Summarizes $254,450 hourly exposure and exportable stakeholder brief.",
    },
    {
      id: "regional-corridor-heatmap",
      priority: 2,
      colSpan: 1,
      variant: "compact",
      reason: "Compares EU-West, EU-Central, UK, and US-East payment health side by side.",
    },
  ];

  // Guarantee exact 16 overview widgets.
  const visibleWidgets: VisibleWidget[] = overviewSpec.slice(
    0,
    OVERVIEW_WIDGET_IDS.length
  );

  return {
    inferredIntent: "Full Operations Overview",
    confidence: 0.95,
    layoutMode: "overview-grid",
    density: "comfortable",
    navigationMode: "sidebar-full",
    workflowStages: [],
    visibleWidgets,
    hiddenWidgetIds: computeHiddenWidgets(visibleWidgets),
    primaryAction: {
      label: "Investigate Active Revenue Risk ($254.5k)",
      actionType: "START_INVESTIGATION",
      urgency: urgencyLevel === "critical" ? "critical" : "high",
    },
    adaptationSummary:
      "Showing the complete 16-widget Full Operations Overview with full sidebar navigation so operators can inspect every payments telemetry signal simultaneously.",
  };
}

function buildInvestigationBlueprint(
  prompt: string,
  urgencyLevel: ActionUrgency
): LayoutBlueprint {
  const mentionsThreeDs = prompt.toLowerCase().includes("3ds");
  const visibleWidgets: VisibleWidget[] = [
    {
      id: "failed-transactions-table",
      priority: 10,
      colSpan: 2,
      variant: "expanded",
      reason:
        "Stage 1 focus: surfaces failing GATEWAY_TIMEOUT and 3DS_AUTH_FAILED transactions with trace links.",
    },
    {
      id: "failure-code-breakdown",
      priority: 9,
      colSpan: 1,
      variant: "full",
      reason:
        "Stage 1 context: isolates infrastructure timeouts from organic INSUFFICIENT_FUNDS declines.",
    },
    {
      id: "root-cause-diagnostics",
      priority: 8,
      colSpan: 2,
      variant: "expanded",
      reason:
        "Stage 2 focus: pinpoints fra-edge-04 TLS pool saturation (94% confidence) and ACS stalls.",
    },
    {
      id: "gateway-health-matrix",
      priority: 7,
      colSpan: 1,
      variant: "full",
      reason:
        "Stage 2 context: contrasts degraded adyen-eu-west-1 against healthy checkout-eu-central-1.",
    },
    {
      id: "correlated-log-stream",
      priority: 6,
      colSpan: 2,
      variant: "full",
      reason:
        "Stage 3 focus: joins transaction traceIds to TLS_POOL_EXHAUSTED and ACS_CHALLENGE_TIMEOUT logs.",
    },
    {
      id: "latency-telemetry-chart",
      priority: 5,
      colSpan: 1,
      variant: "compact",
      reason:
        "Stage 3 context: confirms p95 latency inflection at 17:20 UTC matching first log errors.",
    },
    {
      id: "resolution-playbooks",
      priority: 4,
      colSpan: 2,
      variant: "full",
      reason:
        "Stage 4 focus: presents verified failover and TRA soft-exemption remediation runbooks.",
    },
    {
      id: "one-click-failover-controls",
      priority: 4,
      colSpan: 1,
      variant: "compact",
      reason:
        "Stage 4 action: enables immediate traffic shift once root cause is confirmed.",
    },
  ];

  return {
    inferredIntent: mentionsThreeDs
      ? "Investigate 3DS2 & Gateway Failures"
      : "Investigate Failed Transactions",
    confidence: 0.94,
    layoutMode: "investigation-flow",
    density: "comfortable",
    navigationMode: "stage-stepper",
    workflowStages: [
      {
        id: "stage-failed-transactions",
        label: "Failed Transactions",
        status: "active",
        widgetIds: ["failed-transactions-table", "failure-code-breakdown"],
      },
      {
        id: "stage-root-cause",
        label: "Root Cause",
        status: "pending",
        widgetIds: ["root-cause-diagnostics", "gateway-health-matrix"],
      },
      {
        id: "stage-related-events",
        label: "Related Events",
        status: "pending",
        widgetIds: ["correlated-log-stream", "latency-telemetry-chart"],
      },
      {
        id: "stage-resolution",
        label: "Resolution",
        status: "pending",
        widgetIds: ["resolution-playbooks", "one-click-failover-controls"],
      },
    ],
    visibleWidgets,
    hiddenWidgetIds: computeHiddenWidgets(visibleWidgets),
    primaryAction: mentionsThreeDs
      ? {
          label: "Apply 3DS2 TRA Soft-Exemption Policy",
          actionType: "TRIGGER_3DS_BYPASS",
          urgency: urgencyLevel === "critical" ? "critical" : "high",
        }
      : {
          label: "Inspect Top Failure Trace & Runbook",
          actionType: "INSPECT_TOP_FAILURE",
          urgency: urgencyLevel === "critical" ? "critical" : "high",
        },
    adaptationSummary:
      "Restructured from the 16-widget overview into a 4-stage Investigation Flow (Failed Transactions -> Root Cause -> Related Events -> Resolution) with stage-stepper navigation and 9 non-diagnostic widgets hidden.",
  };
}

function buildWarRoomBlueprint(): LayoutBlueprint {
  const visibleWidgets: VisibleWidget[] = [
    {
      id: "critical-incident-banner",
      priority: 10,
      colSpan: 3,
      variant: "expanded",
      reason:
        "Pinned to top: surfaces active INC-4821 severity, $4,240/min loss rate, and impacted SLA status.",
    },
    {
      id: "one-click-failover-controls",
      priority: 9,
      colSpan: 3,
      variant: "expanded",
      reason:
        "Pinned to top: gives on-call SRE immediate traffic drain and Checkout.com EU failover execution.",
    },
    {
      id: "gateway-health-matrix",
      priority: 8,
      colSpan: 1,
      variant: "compact",
      reason:
        "Real-time circuit-breaker states and capacity headroom for selecting safe failover targets.",
    },
    {
      id: "affected-merchants-panel",
      priority: 7,
      colSpan: 1,
      variant: "compact",
      reason:
        "Tracks Strategic merchants (NordicAir, Veloce) breaching SLA thresholds.",
    },
    {
      id: "smart-retry-queue",
      priority: 6,
      colSpan: 1,
      variant: "compact",
      reason:
        "Queues 381 retry-eligible 504 payment intents for post-failover batch replay.",
    },
    {
      id: "correlated-log-stream",
      priority: 5,
      colSpan: 3,
      variant: "compact",
      reason:
        "Compact live error tail confirming TLS pool drain and canary recovery.",
    },
  ];

  return {
    inferredIntent: "Mitigate Live Gateway Outage",
    confidence: 0.96,
    layoutMode: "incident-war-room",
    density: "compact",
    navigationMode: "command-minimal",
    workflowStages: [
      {
        id: "war-contain",
        label: "Contain Outage",
        status: "active",
        widgetIds: ["critical-incident-banner", "one-click-failover-controls"],
      },
      {
        id: "war-verify",
        label: "Verify Failover",
        status: "pending",
        widgetIds: ["gateway-health-matrix", "affected-merchants-panel"],
      },
      {
        id: "war-recover",
        label: "Replay Stalled Queue",
        status: "pending",
        widgetIds: ["smart-retry-queue", "correlated-log-stream"],
      },
    ],
    visibleWidgets,
    hiddenWidgetIds: computeHiddenWidgets(visibleWidgets),
    primaryAction: {
      label: "Execute Immediate EU-West Failover",
      actionType: "EXECUTE_FAILOVER",
      urgency: "critical",
    },
    adaptationSummary:
      "Morphed into high-density Incident War Room with minimal command chrome, pinning critical alerts and one-click failover controls to the top while stripping non-essential trend charts.",
  };
}

function buildExecutiveBriefBlueprint(): LayoutBlueprint {
  const visibleWidgets: VisibleWidget[] = [
    {
      id: "revenue-kpi-strip",
      priority: 10,
      colSpan: 3,
      variant: "expanded",
      reason:
        "Highlights 24h gross volume ($34.82M), hourly run rate, $254.5k exposure, and $229.2k recoverable revenue.",
    },
    {
      id: "executive-impact-brief",
      priority: 9,
      colSpan: 2,
      variant: "expanded",
      reason:
        "Provides board-ready financial narrative, recovery ETA, and one-click export controls.",
    },
    {
      id: "affected-merchants-panel",
      priority: 8,
      colSpan: 1,
      variant: "compact",
      reason:
        "Summarizes merchant tier exposure and Strategic account SLA impacts.",
    },
    {
      id: "auth-rate-trend-chart",
      priority: 7,
      colSpan: 2,
      variant: "full",
      reason:
        "Clean authorization rate trajectory showing baseline vs current recovery headroom.",
    },
    {
      id: "resolution-playbooks",
      priority: 6,
      colSpan: 1,
      variant: "compact",
      reason:
        "Shows projected dollar recovery and ETA across active remediation options.",
    },
  ];

  return {
    inferredIntent: "Prepare Executive Revenue Summary",
    confidence: 0.94,
    layoutMode: "executive-brief",
    density: "comfortable",
    navigationMode: "command-minimal",
    workflowStages: [],
    visibleWidgets,
    hiddenWidgetIds: computeHiddenWidgets(visibleWidgets),
    primaryAction: {
      label: "Export Executive Revenue Brief",
      actionType: "EXPORT_EXEC_BRIEF",
      urgency: "normal",
    },
    adaptationSummary:
      "Simplified into an Executive Brief combining high-level revenue KPIs, authorization trend charts, merchant exposure, and brief export controls while hiding low-level gateway logs and stack diagnostics.",
  };
}

function buildAccessibilityWizardBlueprint(): LayoutBlueprint {
  const visibleWidgets: VisibleWidget[] = [
    {
      id: "guided-remediation-wizard",
      priority: 10,
      colSpan: 3,
      variant: "expanded",
      reason:
        "Single-focus step-by-step guidance with high-contrast typography and plain-English instructions.",
    },
    {
      id: "one-click-failover-controls",
      priority: 9,
      colSpan: 3,
      variant: "expanded",
      reason:
        "Enlarged, keyboard-accessible confirmation action for the recommended mitigation step.",
    },
    {
      id: "revenue-kpi-strip",
      priority: 8,
      colSpan: 3,
      variant: "compact",
      reason:
        "Minimal status confirmation showing revenue protected once the guided step completes.",
    },
  ];

  return {
    inferredIntent: "Guided Simplified Focus Mode",
    confidence: 0.96,
    layoutMode: "accessibility-wizard",
    density: "spacious",
    navigationMode: "stage-stepper",
    workflowStages: [
      {
        id: "a11y-step-1",
        label: "1. Review Top Issue",
        status: "active",
        widgetIds: ["guided-remediation-wizard"],
      },
      {
        id: "a11y-step-2",
        label: "2. Apply Safe Action",
        status: "pending",
        widgetIds: ["one-click-failover-controls"],
      },
      {
        id: "a11y-step-3",
        label: "3. Verify Recovery",
        status: "pending",
        widgetIds: ["revenue-kpi-strip"],
      },
    ],
    visibleWidgets,
    hiddenWidgetIds: computeHiddenWidgets(visibleWidgets),
    primaryAction: {
      label: "Proceed to Next Guided Step",
      actionType: "ADVANCE_WIZARD_STEP",
      urgency: "normal",
    },
    adaptationSummary:
      "Activated Accessibility & Simplified Focus Mode with spacious padding, step-by-step single-focus layout, large accessible controls, and 14 high-density widgets hidden to reduce cognitive load.",
  };
}

/**
 * Adapts spans and navigation shell cleanly for mobile or narrow viewports.
 */
export function adaptBlueprintForDevice(
  blueprint: LayoutBlueprint,
  deviceContext?: Partial<DeviceContext>
): LayoutBlueprint {
  const normalizedDevice = normalizeDeviceContext(deviceContext);
  if (!normalizedDevice.isMobile && normalizedDevice.viewportWidth >= 768) {
    return blueprint;
  }

  const adaptedWidgets = blueprint.visibleWidgets.map((widget) => ({
    ...widget,
    colSpan: 1 as const,
    variant:
      widget.variant === "expanded" && blueprint.layoutMode !== "accessibility-wizard"
        ? ("full" as const)
        : widget.variant,
  }));

  return {
    ...blueprint,
    navigationMode:
      blueprint.navigationMode === "sidebar-full"
        ? "command-minimal"
        : blueprint.navigationMode,
    visibleWidgets: adaptedWidgets,
    adaptationSummary: `${blueprint.adaptationSummary} Adapted to single-column mobile layout (${normalizedDevice.viewportWidth}px viewport).`,
  };
}

/**
 * Sanitizes any LLM-generated or rule-generated blueprint so every widget ID belongs
 * to the known catalog and hiddenWidgetIds never collide with visibleWidgets.
 */
export function sanitizeBlueprintWidgets(blueprint: LayoutBlueprint): LayoutBlueprint {
  const seenVisible = new Set<string>();
  const cleanVisible: VisibleWidget[] = [];

  for (const widget of blueprint.visibleWidgets) {
    if (!ALL_KNOWN_WIDGET_SET.has(widget.id) || seenVisible.has(widget.id)) {
      continue;
    }
    seenVisible.add(widget.id);
    cleanVisible.push(widget);
  }

  if (cleanVisible.length === 0) {
    return buildOverviewBlueprint("normal");
  }

  const cleanHidden = KNOWN_WIDGET_IDS.filter((id) => !seenVisible.has(id));

  return {
    ...blueprint,
    visibleWidgets: cleanVisible,
    hiddenWidgetIds: cleanHidden,
  };
}

/**
 * Deterministic, 100% offline intent-to-LayoutBlueprint compiler.
 */
export function compileFallbackBlueprint(
  input: FallbackCompileInput
): LayoutBlueprint {
  const prompt = input.prompt ?? "";
  const urgencyLevel: ActionUrgency = input.urgencyLevel ?? "normal";
  const accessibilityMode = input.accessibilityMode ?? false;

  const { mode, confidence, matchedSignals } = detectIntentMode(
    prompt,
    urgencyLevel,
    accessibilityMode
  );

  let blueprint: LayoutBlueprint;
  switch (mode) {
    case "accessibility-wizard":
      blueprint = buildAccessibilityWizardBlueprint();
      break;
    case "incident-war-room":
      blueprint = buildWarRoomBlueprint();
      break;
    case "investigation-flow":
      blueprint = buildInvestigationBlueprint(prompt, urgencyLevel);
      break;
    case "executive-brief":
      blueprint = buildExecutiveBriefBlueprint();
      break;
    case "overview-grid":
    default:
      blueprint = buildOverviewBlueprint(urgencyLevel);
      break;
  }

  const withConfidence: LayoutBlueprint = {
    ...blueprint,
    confidence,
    adaptationSummary:
      matchedSignals.length > 0
        ? `${blueprint.adaptationSummary} (Matched signals: ${matchedSignals.slice(0, 3).join(", ")})`
        : blueprint.adaptationSummary,
  };

  const sanitized = sanitizeBlueprintWidgets(withConfidence);
  const deviceAdapted = adaptBlueprintForDevice(sanitized, input.deviceContext);

  return LayoutBlueprintSchema.parse(deviceAdapted);
}

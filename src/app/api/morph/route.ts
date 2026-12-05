import { GoogleGenAI } from "@google/genai";
import { NextRequest } from "next/server";
import { MOCK_OPS_DATA } from "@/data/mockOpsData";
import {
  applyAdaptationWeights,
  recordIntentHistory,
  syncAdaptationPreferences,
} from "@/lib/adaptationStore";
import {
  adaptBlueprintForDevice,
  compileFallbackBlueprint,
  sanitizeBlueprintWidgets,
} from "@/lib/layoutFallback";
import {
  CompilerEngine,
  LAYOUT_BLUEPRINT_JSON_SCHEMA,
  LayoutBlueprint,
  MorphCompileRequest,
  MorphCompileRequestSchema,
  MorphCompileResponse,
  OVERVIEW_WIDGET_IDS,
  parseLayoutBlueprint,
  UserPreferences,
  WIDGET_CATALOG,
} from "@/types/morph";

const GEMINI_TIMEOUT_MS = 3000;
const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";

const WEBMORPH_SYSTEM_INSTRUCTION = `You are the WebMorph Intent-to-Layout Compiler for a Fintech Payments Operations Console.
Your task is to transform operator intent, viewport context, urgency, accessibility needs, and learned user preferences into a strictly valid LayoutBlueprint JSON object.

Rules:
1. Only emit widget IDs from the provided WIDGET_CATALOG.
2. Place all unused catalog widget IDs into hiddenWidgetIds (disjoint from visibleWidgets).
3. Layout mode guidelines:
   - "overview-grid": Full 16-widget operational overview with "sidebar-full" navigation and "comfortable" density.
   - "investigation-flow": Use when investigating failures/errors/traces. MUST use "stage-stepper" navigation and 4 workflowStages: ["Failed Transactions", "Root Cause", "Related Events", "Resolution"].
   - "incident-war-room": Use for live outages or critical urgency. MUST use "compact" density, "command-minimal" navigation, pin "critical-incident-banner" and "one-click-failover-controls" at highest priority (9-10), and move non-essential charts into hiddenWidgetIds.
   - "executive-brief": Use for executive/board revenue summaries. Prioritize "revenue-kpi-strip", "executive-impact-brief", "auth-rate-trend-chart", and "affected-merchants-panel"; hide raw logs and low-level diagnostics.
   - "accessibility-wizard": Use when accessibilityMode=true or simplified focus is requested. MUST use "spacious" density, "stage-stepper" navigation, and minimal single-focus widgets led by "guided-remediation-wizard".
4. On mobile/narrow viewports (isMobile=true or viewportWidth < 768), use colSpan=1 and avoid "sidebar-full".
5. Provide concise, accurate "reason" per widget and plain-English "adaptationSummary".`;

function buildGeminiUserPrompt(
  input: MorphCompileRequest,
  preferences: UserPreferences
): string {
  const catalogSummary = Object.values(WIDGET_CATALOG)
    .map(
      (entry) =>
        `- ${entry.id} (defaultColSpan=${entry.defaultColSpan}, category=${entry.category}): ${entry.description}`
    )
    .join("\n");

  const opsSnapshot = {
    incidentId: MOCK_OPS_DATA.incidentId,
    headline: MOCK_OPS_DATA.incidentHeadline,
    revenueAtRiskUsd: MOCK_OPS_DATA.revenueKpis.revenueAtRiskUsd,
    recoverableRevenueUsd: MOCK_OPS_DATA.revenueKpis.recoverableRevenueUsd,
    globalAuthRatePct: MOCK_OPS_DATA.revenueKpis.globalAuthRatePct,
    baselineAuthRatePct: MOCK_OPS_DATA.revenueKpis.baselineAuthRatePct,
    failedTxLastHour: MOCK_OPS_DATA.revenueKpis.failedTxLastHour,
    topFailureCodes: ["GATEWAY_TIMEOUT", "3DS_AUTH_FAILED", "ISSUER_UNAVAILABLE", "INSUFFICIENT_FUNDS"],
    criticalMerchants: MOCK_OPS_DATA.affectedMerchants
      .filter((m) => m.healthStatus === "critical")
      .map((m) => m.name),
  };

  return JSON.stringify(
    {
      operatorPrompt: input.prompt || "Full Operations Overview",
      deviceContext: input.deviceContext,
      urgencyLevel: input.urgencyLevel,
      accessibilityMode: input.accessibilityMode,
      learnedUserPreferences: {
        pinnedWidgetIds: preferences.pinnedWidgetIds,
        dismissedWidgetIds: preferences.dismissedWidgetIds,
        downvotedWidgetIds: preferences.downvotedWidgetIds,
        preferredDensity: preferences.preferredDensity,
      },
      defaultOverviewWidgetCount: OVERVIEW_WIDGET_IDS.length,
      widgetCatalog: catalogSummary,
      liveOpsContext: opsSnapshot,
    },
    null,
    2
  );
}

async function compileWithGemini(
  apiKey: string,
  input: MorphCompileRequest,
  preferences: UserPreferences
): Promise<LayoutBlueprint> {
  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const controller = new AbortController();

  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort();
      reject(new Error(`Gemini request timed out after ${GEMINI_TIMEOUT_MS}ms`));
    }, GEMINI_TIMEOUT_MS);
  });

  try {
    const generationPromise = ai.models.generateContent({
      model,
      contents: buildGeminiUserPrompt(input, preferences),
      config: {
        systemInstruction: WEBMORPH_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseJsonSchema: LAYOUT_BLUEPRINT_JSON_SCHEMA,
        temperature: 0.2,
        abortSignal: controller.signal,
      },
    });

    const response = await Promise.race([generationPromise, timeoutPromise]);
    const rawText = response.text?.trim();
    if (!rawText) {
      throw new Error("Gemini returned empty structured output");
    }

    const parsedJson: unknown = JSON.parse(rawText);
    const validated = parseLayoutBlueprint(parsedJson);
    if (!validated.ok) {
      throw new Error(`Gemini blueprint schema mismatch: ${validated.error}`);
    }

    const sanitized = sanitizeBlueprintWidgets(validated.data);
    return adaptBlueprintForDevice(sanitized, input.deviceContext);
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

export async function GET() {
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY?.trim());
  const preferences = await syncAdaptationPreferences();
  return Response.json({
    status: "ok",
    geminiConfigured: hasGeminiKey,
    timeoutMs: GEMINI_TIMEOUT_MS,
    overviewWidgetCount: OVERVIEW_WIDGET_IDS.length,
    learnedPreferencesCount:
      preferences.pinnedWidgetIds.length +
      preferences.dismissedWidgetIds.length +
      preferences.downvotedWidgetIds.length,
  });
}

export async function POST(request: NextRequest) {
  const startedAt = performance.now();

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON payload in /api/morph request." },
      { status: 400 }
    );
  }

  const parsedRequest = MorphCompileRequestSchema.safeParse(rawBody);
  if (!parsedRequest.success) {
    return Response.json(
      {
        error: "Invalid /api/morph request schema.",
        details: parsedRequest.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  const input = parsedRequest.data;
  const mergedProfile = await syncAdaptationPreferences(input.userPreferences);

  // If the user explicitly saved a preferredLayoutMode override and did not provide
  // a prompt, use that layout mode prompt hint for fallback compilation.
  const effectivePrompt =
    !input.prompt && mergedProfile.preferredLayoutMode && !input.accessibilityMode
      ? mergedProfile.preferredLayoutMode.replaceAll("-", " ")
      : input.prompt;

  let baseBlueprint: LayoutBlueprint;
  let engine: CompilerEngine = "local-fallback";
  let fallbackReason: string | null = null;

  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();

  if (geminiApiKey) {
    try {
      baseBlueprint = await compileWithGemini(
        geminiApiKey,
        { ...input, prompt: effectivePrompt },
        mergedProfile
      );
      engine = "gemini";
    } catch (error) {
      fallbackReason =
        error instanceof Error
          ? error.message
          : "Gemini compilation failed; fell back to local engine.";
      baseBlueprint = compileFallbackBlueprint({
        prompt: effectivePrompt,
        deviceContext: input.deviceContext,
        urgencyLevel: input.urgencyLevel,
        accessibilityMode: input.accessibilityMode,
      });
      engine = "local-fallback";
    }
  } else {
    fallbackReason = "GEMINI_API_KEY is not configured in environment.";
    baseBlueprint = compileFallbackBlueprint({
      prompt: effectivePrompt,
      deviceContext: input.deviceContext,
      urgencyLevel: input.urgencyLevel,
      accessibilityMode: input.accessibilityMode,
    });
    engine = "local-fallback";
  }

  const personalizedBlueprint = applyAdaptationWeights(
    baseBlueprint,
    mergedProfile,
    {
      accessibilityMode: input.accessibilityMode,
      urgencyLevel: input.urgencyLevel,
      prompt: input.prompt,
    }
  );

  const compiledAt = new Date().toISOString();
  const updatedProfile = await recordIntentHistory({
    timestamp: compiledAt,
    prompt: input.prompt || "Full Operations Overview",
    inferredIntent: personalizedBlueprint.inferredIntent,
    layoutMode: personalizedBlueprint.layoutMode,
    engine,
  });

  const latencyMs = Math.round((performance.now() - startedAt) * 100) / 100;

  const responsePayload: MorphCompileResponse = {
    blueprint: personalizedBlueprint,
    engine,
    fallbackReason,
    compiledAt,
    latencyMs,
    adaptationProfile: updatedProfile,
  };

  return Response.json(responsePayload, { status: 200 });
}

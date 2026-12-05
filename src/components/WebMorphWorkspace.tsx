"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  DEVICE_PREVIEW_WIDTHS,
  DevicePreviewMode,
  IntentCommandBar,
} from "@/components/IntentCommandBar";
import { MorphCanvas } from "@/components/MorphCanvas";
import {
  OpsFilterContext,
  OpsSimulationState,
} from "@/components/widgets/WidgetRegistry";
import { FailureCode, PaymentTransaction, RESOLUTION_PLAYBOOKS } from "@/data/mockOpsData";
import {
  applyAdaptationWeights,
  clearClientAdaptationProfile,
  DEFAULT_USER_PREFERENCES,
  FeedbackActionPayload,
  loadClientAdaptationProfile,
  mergePreferences,
  reduceUserPreferences,
  saveClientAdaptationProfile,
} from "@/lib/adaptationShared";
import { compileFallbackBlueprint } from "@/lib/layoutFallback";
import {
  ActionUrgency,
  CompilerEngine,
  DensityMode,
  LayoutBlueprint,
  MorphCompileRequest,
  MorphCompileRequestSchema,
  MorphCompileResponse,
  UserPreferences,
} from "@/types/morph";

const INITIAL_SIMULATION: OpsSimulationState = {
  failoverApplied: false,
  traBypassEnabled: false,
  retryBatchExecuted: false,
  notifiedMerchantIds: [],
  executedPlaybookIds: [],
  actionLog: [],
};

export interface WebMorphWorkspaceProps {
  initialBlueprint: LayoutBlueprint;
}

export function WebMorphWorkspace({
  initialBlueprint,
}: WebMorphWorkspaceProps) {
  const [promptValue, setPromptValue] = useState("");
  const [urgencyLevel, setUrgencyLevel] = useState<ActionUrgency>("normal");
  const [devicePreview, setDevicePreview] =
    useState<DevicePreviewMode>("desktop");
  const [accessibilityMode, setAccessibilityMode] = useState(false);

  const [blueprint, setBlueprint] = useState<LayoutBlueprint>(initialBlueprint);
  const [engine, setEngine] = useState<CompilerEngine>("local-fallback");
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [isCompiling, setIsCompiling] = useState(false);
  const [preferences, setPreferences] = useState<UserPreferences>(
    DEFAULT_USER_PREFERENCES
  );

  // Interactive Ops cross-filtering & remediation state
  const [selectedTransactionId, setSelectedTransactionId] = useState<
    string | null
  >(null);
  const [selectedRootCauseId, setSelectedRootCauseId] = useState<string | null>(
    null
  );
  const [selectedMerchantId, setSelectedMerchantId] = useState<string | null>(
    null
  );
  const [selectedFailureCode, setSelectedFailureCode] = useState<
    FailureCode | "ALL"
  >("ALL");
  const [simulation, setSimulation] =
    useState<OpsSimulationState>(INITIAL_SIMULATION);

  // Keep latest preferences ref synchronized outside render
  const prefsRef = useRef<UserPreferences>(preferences);
  useEffect(() => {
    prefsRef.current = preferences;
  }, [preferences]);

  const compileMorph = useCallback(
    async (params: {
      prompt: string;
      urgencyLevel: ActionUrgency;
      devicePreview: DevicePreviewMode;
      accessibilityMode: boolean;
      overridePreferences?: UserPreferences;
    }) => {
      const activePrefs = params.overridePreferences ?? prefsRef.current;
      const viewportWidth = DEVICE_PREVIEW_WIDTHS[params.devicePreview];
      const isMobile = params.devicePreview === "mobile";

      const requestPayload: MorphCompileRequest = MorphCompileRequestSchema.parse({
        prompt: params.prompt,
        deviceContext: {
          viewportWidth,
          isMobile,
        },
        urgencyLevel: params.urgencyLevel,
        accessibilityMode: params.accessibilityMode,
        userPreferences: activePrefs,
      });

      setIsCompiling(true);
      try {
        const res = await fetch("/api/morph", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestPayload),
        });

        if (!res.ok) {
          throw new Error(`/api/morph returned ${res.status}`);
        }

        const data = (await res.json()) as MorphCompileResponse;
        setBlueprint(data.blueprint);
        setEngine(data.engine);
        setLatencyMs(data.latencyMs);

        const synced = mergePreferences(activePrefs, data.adaptationProfile);
        setPreferences(synced);
        saveClientAdaptationProfile(synced);
      } catch {
        const fallback = compileFallbackBlueprint({
          prompt: requestPayload.prompt,
          deviceContext: requestPayload.deviceContext,
          urgencyLevel: requestPayload.urgencyLevel,
          accessibilityMode: requestPayload.accessibilityMode,
        });
        const weighted = applyAdaptationWeights(fallback, activePrefs, {
          accessibilityMode: requestPayload.accessibilityMode,
          urgencyLevel: requestPayload.urgencyLevel,
          prompt: requestPayload.prompt,
        });
        setBlueprint(weighted);
        setEngine("local-fallback");
        setLatencyMs(null);
      } finally {
        setIsCompiling(false);
      }
    },
    []
  );

  // Hydrate client localStorage and sync with server adaptation store on mount
  useEffect(() => {
    let active = true;
    const localProfile = loadClientAdaptationProfile();
    const initialDevice: DevicePreviewMode =
      typeof window !== "undefined" && window.innerWidth < 768
        ? "mobile"
        : "desktop";

    (async () => {
      try {
        const res = await fetch("/api/feedback", { method: "GET" });
        const json = (await res.json()) as {
          ok?: boolean;
          profile?: UserPreferences;
        };
        if (!active) return;

        if (initialDevice === "mobile") {
          setDevicePreview("mobile");
        }

        const merged = mergePreferences(
          json.profile ?? DEFAULT_USER_PREFERENCES,
          localProfile
        );
        prefsRef.current = merged;
        setPreferences(merged);
        saveClientAdaptationProfile(merged);

        // Apply learned weights right away if user has pinned/downvoted/density preferences
        const hasLearnedState =
          merged.pinnedWidgetIds.length > 0 ||
          merged.downvotedWidgetIds.length > 0 ||
          merged.dismissedWidgetIds.length > 0 ||
          merged.preferredDensity !== null ||
          merged.preferredLayoutMode !== null;

        if (hasLearnedState || initialDevice === "mobile") {
          await compileMorph({
            prompt: "",
            urgencyLevel: "normal",
            devicePreview: initialDevice,
            accessibilityMode: false,
            overridePreferences: merged,
          });
        }
      } catch {
        if (!active) return;
        setPreferences(localProfile);
      }
    })();

    return () => {
      active = false;
    };
  }, [compileMorph]);

  const sendFeedback = useCallback(
    async (payload: FeedbackActionPayload) => {
      const optimistic =
        payload.action === "reset"
          ? { ...DEFAULT_USER_PREFERENCES }
          : reduceUserPreferences(prefsRef.current, payload);

      setPreferences(optimistic);
      if (payload.action === "reset") {
        clearClientAdaptationProfile();
      } else {
        saveClientAdaptationProfile(optimistic);
      }

      try {
        const res = await fetch("/api/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            ok: boolean;
            profile: UserPreferences;
          };
          setPreferences(data.profile);
          if (payload.action === "reset") {
            clearClientAdaptationProfile();
          } else {
            saveClientAdaptationProfile(data.profile);
          }

          await compileMorph({
            prompt: promptValue,
            urgencyLevel,
            devicePreview,
            accessibilityMode,
            overridePreferences: data.profile,
          });
          return;
        }
      } catch {
        // Offline / local optimistic fallback
      }

      await compileMorph({
        prompt: promptValue,
        urgencyLevel,
        devicePreview,
        accessibilityMode,
        overridePreferences: optimistic,
      });
    },
    [
      accessibilityMode,
      compileMorph,
      devicePreview,
      promptValue,
      urgencyLevel,
    ]
  );

  const handleSubmitIntent = useCallback(
    (override?: {
      prompt?: string;
      urgencyLevel?: ActionUrgency;
      devicePreview?: DevicePreviewMode;
      accessibilityMode?: boolean;
    }) => {
      const nextPrompt =
        override?.prompt !== undefined ? override.prompt : promptValue;
      const nextUrgency = override?.urgencyLevel ?? urgencyLevel;
      const nextDevice = override?.devicePreview ?? devicePreview;
      const nextAccessibility =
        override?.accessibilityMode ?? accessibilityMode;

      setPromptValue(nextPrompt);
      setUrgencyLevel(nextUrgency);
      setDevicePreview(nextDevice);
      setAccessibilityMode(nextAccessibility);

      void compileMorph({
        prompt: nextPrompt,
        urgencyLevel: nextUrgency,
        devicePreview: nextDevice,
        accessibilityMode: nextAccessibility,
      });
    },
    [
      accessibilityMode,
      compileMorph,
      devicePreview,
      promptValue,
      urgencyLevel,
    ]
  );

  const appendActionLog = useCallback((message: string) => {
    const timestamp = new Date().toISOString().slice(11, 19) + " UTC";
    setSimulation((prev) => ({
      ...prev,
      actionLog: [
        { id: `act_${Date.now()}_${Math.random()}`, timestamp, message },
        ...prev.actionLog,
      ].slice(0, 8),
    }));
  }, []);

  const opsContext: OpsFilterContext = {
    selectedTransactionId,
    selectedRootCauseId,
    selectedMerchantId,
    selectedFailureCode,
    onSelectTransaction: (tx: PaymentTransaction | null) => {
      if (!tx) {
        setSelectedTransactionId(null);
        return;
      }
      setSelectedTransactionId(tx.id);
      if (tx.rootCauseId) setSelectedRootCauseId(tx.rootCauseId);
      setSelectedMerchantId(tx.merchantId);
    },
    onSelectRootCause: (rcId) => setSelectedRootCauseId(rcId),
    onSelectMerchant: (merchantId) => setSelectedMerchantId(merchantId),
    onSelectFailureCode: (code) => setSelectedFailureCode(code),
    simulation,
    onTriggerFailover: () => {
      setSimulation((prev) => ({
        ...prev,
        failoverApplied: true,
        executedPlaybookIds: Array.from(
          new Set([...prev.executedPlaybookIds, "pb_failover_eu_west"])
        ),
      }));
      appendActionLog(
        "Drained adyen-eu-west-1 to 5%; promoted checkout-eu-central-1 primary."
      );
    },
    onToggleTraBypass: () => {
      setSimulation((prev) => {
        const next = !prev.traBypassEnabled;
        return {
          ...prev,
          traBypassEnabled: next,
          executedPlaybookIds: next
            ? Array.from(
                new Set([...prev.executedPlaybookIds, "pb_3ds_soft_exemptions"])
              )
            : prev.executedPlaybookIds.filter(
                (id) => id !== "pb_3ds_soft_exemptions"
              ),
        };
      });
      appendActionLog("Toggled PSD2 3DS2 TRA adaptive soft-exemption policy.");
    },
    onRunRetryBatch: () => {
      setSimulation((prev) => ({
        ...prev,
        retryBatchExecuted: true,
        executedPlaybookIds: Array.from(
          new Set([...prev.executedPlaybookIds, "pb_smart_retry_queue"])
        ),
      }));
      appendActionLog(
        "Dispatched smart-retry replay for 381 eligible GATEWAY_TIMEOUT & RC91 intents."
      );
    },
    onNotifyMerchants: (merchantIds) => {
      const targets = merchantIds ?? ["mrc_nordic_air", "mrc_veloce_retail"];
      setSimulation((prev) => ({
        ...prev,
        notifiedMerchantIds: Array.from(
          new Set([...prev.notifiedMerchantIds, ...targets])
        ),
      }));
      appendActionLog(
        `Sent live SLA mitigation status bulletin to ${targets.length} merchant account(s).`
      );
    },
    onExecutePlaybook: (playbookId) => {
      const pb = RESOLUTION_PLAYBOOKS.find((p) => p.id === playbookId);
      setSimulation((prev) => ({
        ...prev,
        failoverApplied:
          playbookId === "pb_failover_eu_west" ? true : prev.failoverApplied,
        traBypassEnabled:
          playbookId === "pb_3ds_soft_exemptions" ? true : prev.traBypassEnabled,
        retryBatchExecuted:
          playbookId === "pb_smart_retry_queue" ? true : prev.retryBatchExecuted,
        executedPlaybookIds: Array.from(
          new Set([...prev.executedPlaybookIds, playbookId])
        ),
      }));
      appendActionLog(`Executed runbook: ${pb?.title ?? playbookId}`);
    },
    onResetSimulation: () => {
      setSimulation(INITIAL_SIMULATION);
    },
  };

  return (
    <div className="min-h-screen flex flex-col">
      <IntentCommandBar
        promptValue={promptValue}
        onPromptChange={setPromptValue}
        onSubmitIntent={handleSubmitIntent}
        urgencyLevel={urgencyLevel}
        onUrgencyChange={(nextUrgency) =>
          handleSubmitIntent({ urgencyLevel: nextUrgency })
        }
        devicePreview={devicePreview}
        onDevicePreviewChange={(nextDevice) =>
          handleSubmitIntent({ devicePreview: nextDevice })
        }
        accessibilityMode={accessibilityMode}
        onAccessibilityToggle={() =>
          handleSubmitIntent({ accessibilityMode: !accessibilityMode })
        }
        onDensityOverride={(density: DensityMode | null) =>
          void sendFeedback({ action: "layout-override", density })
        }
        onResetAdaptation={() => void sendFeedback({ action: "reset" })}
        isCompiling={isCompiling}
        engine={engine}
        latencyMs={latencyMs}
        blueprint={blueprint}
        preferences={preferences}
      />

      <main className="flex-1">
        <MorphCanvas
          blueprint={blueprint}
          preferences={preferences}
          devicePreview={devicePreview}
          accessibilityMode={accessibilityMode}
          ops={opsContext}
          onTriggerIntent={(nextPrompt) =>
            handleSubmitIntent({
              prompt: nextPrompt,
              urgencyLevel:
                nextPrompt.toLowerCase().includes("outage") ||
                nextPrompt.toLowerCase().includes("high urgency")
                  ? "critical"
                  : nextPrompt.toLowerCase().includes("investigate")
                  ? "high"
                  : "normal",
              accessibilityMode: nextPrompt
                .toLowerCase()
                .includes("accessibility"),
            })
          }
          onPinToggle={(widgetId, pinned) =>
            void sendFeedback({
              action: pinned ? "unpin-widget" : "pin-widget",
              widgetId,
            })
          }
          onWidgetThumbsUp={(widgetId) =>
            void sendFeedback({
              action: "thumbs-up",
              targetType: "widget",
              widgetId,
            })
          }
          onWidgetThumbsDown={(widgetId) =>
            void sendFeedback({
              action: "thumbs-down",
              targetType: "widget",
              widgetId,
            })
          }
          onDismissWidget={(widgetId) =>
            void sendFeedback({ action: "dismiss-widget", widgetId })
          }
          onRestoreWidget={(widgetId) =>
            void sendFeedback({ action: "pin-widget", widgetId })
          }
          onLayoutVote={(vote) =>
            void sendFeedback({
              action: vote,
              targetType: "layout",
              layoutMode: blueprint.layoutMode,
              intent: blueprint.inferredIntent,
            })
          }
        />
      </main>
    </div>
  );
}

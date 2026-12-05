"use client";

import React, { useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronRight,
  Columns2,
  Eye,
  EyeOff,
  HelpCircle,
  LayoutGrid,
  Pin,
  PinOff,
  SlidersHorizontal,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
  Zap,
} from "lucide-react";
import { DevicePreviewMode } from "@/components/IntentCommandBar";
import {
  getWidgetIcon,
  isRegisteredWidgetId,
  OpsFilterContext,
  WidgetRegistry,
} from "@/components/widgets/WidgetRegistry";
import {
  KnownWidgetId,
  LayoutBlueprint,
  UserPreferences,
  VisibleWidget,
  WIDGET_CATALOG,
} from "@/types/morph";

export interface MorphCanvasProps {
  blueprint: LayoutBlueprint;
  baselineBlueprint: LayoutBlueprint;
  preferences: UserPreferences;
  devicePreview: DevicePreviewMode;
  accessibilityMode: boolean;
  compareMode: boolean;
  onToggleCompare: () => void;
  onOpenInspector: () => void;
  ops: OpsFilterContext;
  onTriggerIntent: (prompt: string) => void;
  onPinToggle: (widgetId: string, pinned: boolean) => void;
  onWidgetThumbsUp: (widgetId: string) => void;
  onWidgetThumbsDown: (widgetId: string) => void;
  onDismissWidget: (widgetId: string) => void;
  onRestoreWidget: (widgetId: string) => void;
  onLayoutVote: (vote: "thumbs-up" | "thumbs-down") => void;
}

function getDensityStyles(
  density: LayoutBlueprint["density"],
  isWizard: boolean
) {
  if (isWizard || density === "spacious") {
    return {
      gridGap: "gap-5",
      cardPad: "p-5",
      headerPad: "px-5 py-4",
      titleSize: "text-base",
      buttonSize: "min-h-10 px-3 text-xs",
    };
  }
  if (density === "compact") {
    return {
      gridGap: "gap-2.5",
      cardPad: "p-3",
      headerPad: "px-3 py-2",
      titleSize: "text-xs",
      buttonSize: "px-2 py-1 text-[11px]",
    };
  }
  return {
    gridGap: "gap-4",
    cardPad: "p-4",
    headerPad: "px-4 py-3",
    titleSize: "text-sm",
    buttonSize: "px-2.5 py-1 text-[11px]",
  };
}

function getColSpanClass(
  colSpan: VisibleWidget["colSpan"],
  devicePreview: DevicePreviewMode
): string {
  if (devicePreview === "mobile") {
    return "col-span-1";
  }
  if (devicePreview === "tablet") {
    return colSpan === 1 ? "col-span-1" : "col-span-2";
  }
  switch (colSpan) {
    case 3:
      return "col-span-1 lg:col-span-3";
    case 2:
      return "col-span-1 lg:col-span-2";
    case 1:
    default:
      return "col-span-1";
  }
}

export function MorphCanvas({
  blueprint,
  baselineBlueprint,
  preferences,
  devicePreview,
  accessibilityMode,
  compareMode,
  onToggleCompare,
  onOpenInspector,
  ops,
  onTriggerIntent,
  onPinToggle,
  onWidgetThumbsUp,
  onWidgetThumbsDown,
  onDismissWidget,
  onRestoreWidget,
  onLayoutVote,
}: MorphCanvasProps) {
  const [stageSelection, setStageSelection] = useState<{
    mode: string;
    index: number;
  }>({ mode: blueprint.layoutMode, index: 0 });
  const [showHiddenDrawer, setShowHiddenDrawer] = useState(false);

  const activeStageIndex =
    stageSelection.mode === blueprint.layoutMode ? stageSelection.index : 0;

  const setActiveStageIndex = (
    updater: number | ((prev: number) => number)
  ) => {
    setStageSelection((prev) => {
      const base = prev.mode === blueprint.layoutMode ? prev.index : 0;
      const next = typeof updater === "function" ? updater(base) : updater;
      return { mode: blueprint.layoutMode, index: next };
    });
  };

  const isWizardMode =
    accessibilityMode || blueprint.layoutMode === "accessibility-wizard";
  const styles = getDensityStyles(blueprint.density, isWizardMode);

  const stageList = blueprint.workflowStages;
  const clampedStageIndex =
    stageList.length > 0
      ? Math.min(activeStageIndex, stageList.length - 1)
      : 0;
  const activeStage = stageList[clampedStageIndex];
  const activeStageWidgetSet = new Set(activeStage?.widgetIds ?? []);

  const gridColsClass =
    devicePreview === "mobile"
      ? "grid-cols-1"
      : devicePreview === "tablet"
      ? "grid-cols-1 md:grid-cols-2"
      : "grid-cols-1 lg:grid-cols-3";

  const containerMaxWidth =
    devicePreview === "mobile"
      ? "max-w-[420px] border-x border-zinc-800/80 bg-zinc-950/60 px-3"
      : devicePreview === "tablet"
      ? "max-w-[920px] border-x border-zinc-800/60 px-4"
      : "max-w-[1600px] px-4 sm:px-6";

  const handlePrimaryAction = () => {
    switch (blueprint.primaryAction.actionType) {
      case "EXECUTE_FAILOVER":
        ops.onTriggerFailover();
        break;
      case "TRIGGER_3DS_BYPASS":
        ops.onToggleTraBypass();
        break;
      case "START_INVESTIGATION":
      case "INSPECT_TOP_FAILURE":
        onTriggerIntent("Investigate today's failed transactions");
        break;
      case "EXPORT_EXEC_BRIEF":
        onTriggerIntent("Prepare executive revenue summary");
        break;
      case "ADVANCE_WIZARD_STEP":
        if (stageList.length > 0) {
          setActiveStageIndex((prev) => (prev + 1) % stageList.length);
        }
        break;
      default:
        ops.onTriggerFailover();
        break;
    }
  };

  const urgencyCtaClass =
    blueprint.primaryAction.urgency === "critical"
      ? "bg-rose-500 text-white hover:bg-rose-400 shadow-lg shadow-rose-950/50"
      : blueprint.primaryAction.urgency === "high"
      ? "bg-amber-400 text-zinc-950 hover:bg-amber-300"
      : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400";

  return (
    <LayoutGroup>
      <div className={`mx-auto w-full pt-5 pb-28 transition-all duration-300 ${containerMaxWidth}`}>
        {/* Dynamic Navigation Chrome #1: command-minimal top action bar */}
        {blueprint.navigationMode === "command-minimal" && (
          <motion.div
            layout
            layoutId="nav-chrome"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/90 px-4 py-3"
          >
            <div className="flex items-center gap-3">
              <span
                className={`inline-flex h-2.5 w-2.5 rounded-full ${
                  blueprint.primaryAction.urgency === "critical"
                    ? "animate-pulse bg-rose-500"
                    : "bg-emerald-400"
                }`}
              />
              <div>
                <div className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                  Command Minimal • {blueprint.layoutMode}
                </div>
                <div className="text-sm font-semibold text-zinc-100">
                  {blueprint.inferredIntent}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePrimaryAction}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${urgencyCtaClass}`}
              >
                <Zap className="h-3.5 w-3.5" />
                {blueprint.primaryAction.label}
              </button>
              <button
                type="button"
                onClick={() => onTriggerIntent("")}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Full Overview
              </button>
            </div>
          </motion.div>
        )}

        {/* Dynamic Navigation Chrome #2: stage-stepper interactive workflow bar */}
        {blueprint.navigationMode === "stage-stepper" && stageList.length > 0 && (
          <motion.nav
            layout
            layoutId="nav-chrome"
            aria-label="Workflow stages"
            className="mb-4 rounded-xl border border-zinc-800 bg-zinc-900/85 p-3.5"
          >
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] uppercase text-sky-300">
                  Stage Stepper
                </span>
                <span className="text-sm font-semibold text-zinc-100">
                  {blueprint.inferredIntent}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={clampedStageIndex === 0}
                  onClick={() =>
                    setActiveStageIndex((prev) => Math.max(0, prev - 1))
                  }
                  className={`inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-950 text-zinc-300 hover:bg-zinc-800 disabled:opacity-40 ${styles.buttonSize}`}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={clampedStageIndex >= stageList.length - 1}
                  onClick={() =>
                    setActiveStageIndex((prev) =>
                      Math.min(stageList.length - 1, prev + 1)
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-40 ${styles.buttonSize}`}
                >
                  Next Stage
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  className={`inline-flex items-center gap-1 rounded-md font-semibold transition ${urgencyCtaClass} ${styles.buttonSize}`}
                >
                  {blueprint.primaryAction.label}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {stageList.map((stage, idx) => {
                const isCurrent = idx === clampedStageIndex;
                const isDone = idx < clampedStageIndex || stage.status === "done";
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => setActiveStageIndex(idx)}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition ${
                      isCurrent
                        ? "border-sky-500/60 bg-sky-500/15 text-zinc-100"
                        : isDone
                        ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                        : "border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                          isCurrent
                            ? "bg-sky-500 text-zinc-950"
                            : isDone
                            ? "bg-emerald-500 text-zinc-950"
                            : "bg-zinc-800 text-zinc-300"
                        }`}
                      >
                        {isDone && !isCurrent ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          idx + 1
                        )}
                      </span>
                      <div>
                        <div className="text-xs font-semibold">{stage.label}</div>
                        <div className="font-mono text-[10px] opacity-75">
                          {stage.widgetIds.length} widgets
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
                  </button>
                );
              })}
            </div>
          </motion.nav>
        )}

        {/* Main Workspace Split: Optional Sidebar-Full + Morphing Widget Grid */}
        <div
          className={`flex gap-5 ${
            blueprint.navigationMode === "sidebar-full" &&
            devicePreview === "desktop"
              ? "flex-row items-start"
              : "flex-col"
          }`}
        >
          {/* Dynamic Navigation Chrome #3: sidebar-full */}
          {blueprint.navigationMode === "sidebar-full" && (
            <motion.aside
              layout
              layoutId="nav-chrome"
              className={`shrink-0 rounded-xl border border-zinc-800/90 bg-zinc-900/80 p-4 ${
                devicePreview === "desktop"
                  ? "w-64 sticky top-44 max-h-[calc(100vh-18rem)] overflow-y-auto"
                  : "w-full"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  Ops Console Nav
                </span>
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                  {blueprint.visibleWidgets.length} Active
                </span>
              </div>

              <div className="mt-3 space-y-1">
                {[
                  { label: "Full Operations (16)", prompt: "" },
                  {
                    label: "Failed Tx Investigation",
                    prompt: "Investigate today's failed transactions",
                  },
                  {
                    label: "Gateway War Room",
                    prompt: "Live gateway outage / high urgency",
                  },
                  {
                    label: "Executive Brief",
                    prompt: "Prepare executive revenue summary",
                  },
                  {
                    label: "Accessibility Wizard",
                    prompt: "Accessibility / simplified focus mode",
                  },
                ].map((navItem) => (
                  <button
                    key={navItem.label}
                    type="button"
                    onClick={() => onTriggerIntent(navItem.prompt)}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-zinc-300 transition hover:bg-zinc-800/80 hover:text-white"
                  >
                    <span>{navItem.label}</span>
                    <ChevronRight className="h-3.5 w-3.5 text-zinc-500" />
                  </button>
                ))}
              </div>

              <div className="mt-4 border-t border-zinc-800 pt-3">
                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  className={`flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${urgencyCtaClass}`}
                >
                  <Activity className="h-3.5 w-3.5" />
                  {blueprint.primaryAction.label}
                </button>
              </div>

              <div className="mt-4 border-t border-zinc-800 pt-3 text-[11px] text-zinc-400">
                <div className="font-mono uppercase tracking-wider text-zinc-500">
                  Adaptation Memory
                </div>
                <div className="mt-1.5 space-y-1">
                  <div className="flex justify-between">
                    <span>Pinned (+3)</span>
                    <span className="font-mono text-emerald-300">
                      {preferences.pinnedWidgetIds.length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Downvoted (-3)</span>
                    <span className="font-mono text-amber-300">
                      {preferences.downvotedWidgetIds.length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Dismissed</span>
                    <span className="font-mono text-rose-300">
                      {preferences.dismissedWidgetIds.length}
                    </span>
                  </div>
                </div>
              </div>
            </motion.aside>
          )}

          {/* Right / Main Morphing Surface */}
          <div className="min-w-0 flex-1 space-y-4">
            {/* Explainable Adaptation Summary Banner */}
            <motion.div
              layout
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800/90 bg-zinc-900/70 px-4 py-2.5"
            >
              <div className="flex items-start gap-2.5 text-xs text-zinc-300">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <div>
                  <span className="font-semibold text-zinc-100">
                    Why the UI adapted:
                  </span>{" "}
                  <span>{blueprint.adaptationSummary}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenInspector}
                  className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/25"
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  Why Morphed?
                </button>
                <button
                  type="button"
                  title="Thumbs up this morphed layout"
                  onClick={() => onLayoutVote("thumbs-up")}
                  className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-300"
                >
                  <ThumbsUp className="h-3 w-3" />
                  Helpful
                </button>
                <button
                  type="button"
                  title="Thumbs down this layout"
                  onClick={() => onLayoutVote("thumbs-down")}
                  className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-300 hover:border-rose-500/40 hover:text-rose-300"
                >
                  <ThumbsDown className="h-3 w-3" />
                </button>
                {blueprint.hiddenWidgetIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowHiddenDrawer((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800"
                  >
                    {showHiddenDrawer ? (
                      <EyeOff className="h-3 w-3" />
                    ) : (
                      <Eye className="h-3 w-3" />
                    )}
                    {blueprint.hiddenWidgetIds.length} Hidden
                  </button>
                )}
              </div>
            </motion.div>

            {/* Compare Before/After Split View */}
            <AnimatePresence>
              {compareMode && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="rounded-xl border border-sky-500/40 bg-zinc-950/90 p-4 shadow-lg"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Columns2 className="h-4 w-4 text-sky-400" />
                      <span className="text-xs font-semibold text-zinc-100">
                        Before vs. After Morph Comparison
                      </span>
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                        {Math.max(
                          0,
                          Math.round(
                            ((baselineBlueprint.visibleWidgets.length -
                              blueprint.visibleWidgets.length) /
                              baselineBlueprint.visibleWidgets.length) *
                              100
                          )
                        )}
                        % Cognitive Load Reduction
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleCompare}
                      className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-400 hover:text-zinc-100"
                    >
                      <X className="h-3 w-3" />
                      Close Compare
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {/* BEFORE: Static 16-Widget Chaos */}
                    <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-3">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold uppercase tracking-wider text-rose-300">
                          BEFORE • Static 16-Widget Dashboard
                        </span>
                        <span className="font-mono text-[11px] text-zinc-400">
                          {baselineBlueprint.visibleWidgets.length} widgets •{" "}
                          {baselineBlueprint.navigationMode}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                        {baselineBlueprint.visibleWidgets.map((bw) => {
                          const stillActive = blueprint.visibleWidgets.some(
                            (vw) => vw.id === bw.id
                          );
                          const label = isRegisteredWidgetId(bw.id)
                            ? WIDGET_CATALOG[bw.id].title
                            : bw.id;
                          return (
                            <div
                              key={`before-${bw.id}`}
                              className={`rounded border px-2 py-1.5 text-[10px] ${
                                stillActive
                                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                                  : "border-zinc-800 bg-zinc-950/70 text-zinc-500 line-through"
                              }`}
                            >
                              <div className="truncate font-medium">{label}</div>
                              <div className="font-mono text-[9px] opacity-75">
                                {stillActive ? "Kept / Promoted" : "Pruned"}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* AFTER: Active Intent-Morphed Blueprint */}
                    <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/10 p-3">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold uppercase tracking-wider text-emerald-300">
                          AFTER • {blueprint.inferredIntent}
                        </span>
                        <span className="font-mono text-[11px] text-zinc-300">
                          {blueprint.visibleWidgets.length} active •{" "}
                          {blueprint.navigationMode} • {blueprint.density}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {blueprint.visibleWidgets.slice(0, 6).map((aw) => {
                          const label = isRegisteredWidgetId(aw.id)
                            ? WIDGET_CATALOG[aw.id].title
                            : aw.id;
                          return (
                            <div
                              key={`after-${aw.id}`}
                              className="flex items-center justify-between gap-2 rounded border border-emerald-500/25 bg-zinc-950/80 px-2.5 py-1.5 text-[11px]"
                            >
                              <span className="truncate font-medium text-zinc-100">
                                {label}
                              </span>
                              <span className="shrink-0 font-mono text-[10px] text-emerald-300">
                                P{aw.priority} • span {aw.colSpan} • {aw.variant}
                              </span>
                            </div>
                          );
                        })}
                        {blueprint.visibleWidgets.length > 6 && (
                          <div className="text-right font-mono text-[10px] text-zinc-400">
                            +{blueprint.visibleWidgets.length - 6} more active widgets
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Optional Hidden Widgets Drawer */}
            <AnimatePresence>
              {showHiddenDrawer && blueprint.hiddenWidgetIds.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5"
                >
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-semibold text-zinc-200">
                      Pruned Widgets (Moved out of active intent focus)
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowHiddenDrawer(false)}
                      className="text-zinc-500 hover:text-zinc-300"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {blueprint.hiddenWidgetIds.map((id) => {
                      const title = isRegisteredWidgetId(id)
                        ? WIDGET_CATALOG[id].title
                        : id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onRestoreWidget(id)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-300 hover:border-emerald-500/50 hover:text-emerald-300"
                        >
                          <Pin className="h-3 w-3" />
                          Restore & Pin: {title}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Morphing Framer Motion Grid */}
            <div className={`grid ${gridColsClass} ${styles.gridGap}`}>
              <AnimatePresence mode="popLayout">
                {blueprint.visibleWidgets.map((widget) => {
                  if (!isRegisteredWidgetId(widget.id)) {
                    return null;
                  }

                  const widgetId: KnownWidgetId = widget.id;
                  const meta = WIDGET_CATALOG[widgetId];
                  const Icon = getWidgetIcon(widgetId);
                  const isPinned = preferences.pinnedWidgetIds.includes(widgetId);
                  const isDownvoted =
                    preferences.downvotedWidgetIds.includes(widgetId);
                  const voteScore = preferences.widgetFeedbackScores[widgetId] ?? 0;
                  const isStageHighlighted =
                    blueprint.navigationMode === "stage-stepper" &&
                    activeStageWidgetSet.has(widgetId);

                  return (
                    <motion.section
                      key={widgetId}
                      layout
                      layoutId={widgetId}
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.94 }}
                      transition={{
                        layout: {
                          type: "spring",
                          stiffness: 320,
                          damping: 30,
                          mass: 0.85,
                        },
                        opacity: { duration: 0.18 },
                      }}
                      className={`${getColSpanClass(
                        widget.colSpan,
                        devicePreview
                      )} flex flex-col overflow-hidden rounded-xl border bg-zinc-900/80 shadow-sm transition-colors ${
                        isStageHighlighted
                          ? "border-sky-500/60 ring-1 ring-sky-500/30"
                          : isPinned
                          ? "border-emerald-500/45"
                          : isWizardMode
                          ? "border-zinc-700"
                          : "border-zinc-800/90 hover:border-zinc-700/90"
                      }`}
                    >
                      {/* Widget Header with Priority, Weight Feedback Badge, Variant, and Feedback Controls */}
                      <div
                        className={`flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border-b border-zinc-800/80 bg-zinc-900/90 ${styles.headerPad}`}
                      >
                        <div className="flex min-w-[140px] flex-1 items-center gap-2 overflow-hidden">
                          <Icon className="h-4 w-4 shrink-0 text-emerald-400" />
                          <h2
                            className={`truncate font-semibold text-zinc-100 ${styles.titleSize}`}
                          >
                            {meta.title}
                          </h2>
                        </div>

                        <div className="flex flex-wrap items-center gap-1">
                          <span className="shrink-0 whitespace-nowrap rounded border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                            P{widget.priority}
                          </span>
                          {isPinned && (
                            <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-0.5 rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                              <ArrowUp className="h-2.5 w-2.5" />
                              +3 Pin
                            </span>
                          )}
                          {isDownvoted && (
                            <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-0.5 rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                              <ArrowDown className="h-2.5 w-2.5" />
                              -3 Vote
                            </span>
                          )}
                          {!isPinned && !isDownvoted && voteScore > 0 && (
                            <span className="shrink-0 whitespace-nowrap rounded border border-sky-500/35 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
                              +{Math.min(2, voteScore)} Boost
                            </span>
                          )}
                          <span className="hidden shrink-0 whitespace-nowrap rounded border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 xl:inline">
                            {widget.variant}
                          </span>
                          {isStageHighlighted && (
                            <span className="shrink-0 whitespace-nowrap rounded border border-sky-500/40 bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
                              Active Step
                            </span>
                          )}

                          <button
                            type="button"
                            title={widget.reason}
                            className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[10px] text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                          >
                            <HelpCircle className="h-3.5 w-3.5" />
                            <span className="hidden xl:inline">Why</span>
                          </button>

                          <button
                            type="button"
                            title={
                              isPinned
                                ? "Unpin widget"
                                : "Pin widget (+3 priority boost)"
                            }
                            onClick={() => onPinToggle(widgetId, isPinned)}
                            className={`rounded p-1 transition ${
                              isPinned
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                            }`}
                          >
                            {isPinned ? (
                              <PinOff className="h-3.5 w-3.5" />
                            ) : (
                              <Pin className="h-3.5 w-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            title="Upvote widget relevance"
                            onClick={() => onWidgetThumbsUp(widgetId)}
                            className="rounded p-1 text-zinc-500 transition hover:bg-zinc-800 hover:text-emerald-300"
                          >
                            <ThumbsUp className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            title="Downvote widget (-3 priority)"
                            onClick={() => onWidgetThumbsDown(widgetId)}
                            className={`rounded p-1 transition ${
                              isDownvoted
                                ? "bg-amber-500/20 text-amber-300"
                                : "text-zinc-500 hover:bg-zinc-800 hover:text-amber-300"
                            }`}
                          >
                            <ThumbsDown className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            title="Dismiss widget (-3 priority & hide)"
                            onClick={() => onDismissWidget(widgetId)}
                            className="rounded p-1 text-zinc-500 transition hover:bg-zinc-800 hover:text-rose-300"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Explainability Reason Bar (Shown in Full/Expanded/Wizard) */}
                      {(widget.variant !== "compact" || isWizardMode) && (
                        <div className="border-b border-zinc-800/50 bg-zinc-950/40 px-3.5 py-1.5 text-[11px] text-zinc-400">
                          {widget.reason}
                        </div>
                      )}

                      {/* Widget Body */}
                      <div className={`flex-1 ${styles.cardPad}`}>
                        <WidgetRegistry
                          widgetId={widgetId}
                          variant={widget.variant}
                          layoutMode={blueprint.layoutMode}
                          isAccessibilityMode={isWizardMode}
                          activeStageIndex={clampedStageIndex}
                          onAdvanceWizardStep={() =>
                            setActiveStageIndex((prev) =>
                              stageList.length > 0
                                ? (prev + 1) % stageList.length
                                : 0
                            )
                          }
                          ops={ops}
                        />
                      </div>
                    </motion.section>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </LayoutGroup>
  );
}

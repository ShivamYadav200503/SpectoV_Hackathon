"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  Cpu,
  EyeOff,
  History,
  Layers,
  Pin,
  Sparkles,
  ThumbsDown,
  X,
} from "lucide-react";
import { isRegisteredWidgetId } from "@/components/widgets/WidgetRegistry";
import {
  CompilerEngine,
  LayoutBlueprint,
  OVERVIEW_WIDGET_IDS,
  UserPreferences,
  WIDGET_CATALOG,
} from "@/types/morph";

export interface MorphInspectorProps {
  open: boolean;
  onClose: () => void;
  blueprint: LayoutBlueprint;
  engine: CompilerEngine;
  fallbackReason: string | null;
  latencyMs: number | null;
  preferences: UserPreferences;
  onPinWidget: (widgetId: string) => void;
}

export function MorphInspector({
  open,
  onClose,
  blueprint,
  engine,
  fallbackReason,
  latencyMs,
  preferences,
  onPinWidget,
}: MorphInspectorProps) {
  const baselineCount = OVERVIEW_WIDGET_IDS.length; // 16
  const activeCount = blueprint.visibleWidgets.length;
  const hiddenCount = blueprint.hiddenWidgetIds.length;
  const cognitiveReductionPct = Math.max(
    0,
    Math.round(((baselineCount - activeCount) / baselineCount) * 100)
  );
  const stageCount = blueprint.workflowStages.length;

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Subtle Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs"
          />

          {/* Right Slide-Over Drawer */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            aria-label="Why the UI Morphed Inspector"
            className="fixed right-0 top-0 bottom-0 z-50 flex w-full max-w-md flex-col border-l border-zinc-800 bg-zinc-950 shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-300">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-zinc-100">
                    Why the UI Morphed
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    Live Intent-to-Layout Explainability Inspector
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Morph Inspector"
                className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
              {/* Detected Intent + Confidence + Engine */}
              <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      Detected Intent
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-zinc-100">
                      {blueprint.inferredIntent}
                    </div>
                  </div>
                  <span className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 font-mono text-xs font-semibold text-emerald-300">
                    {Math.round(blueprint.confidence * 100)}% conf
                  </span>
                </div>

                {/* Confidence Progress Bar */}
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${Math.round(blueprint.confidence * 100)}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="rounded-lg border border-zinc-800/90 bg-zinc-950/70 p-2.5">
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                      Compiler Engine
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] font-semibold text-zinc-100">
                      <Cpu className="h-3.5 w-3.5 text-sky-400" />
                      {engine === "gemini"
                        ? "Gemini AI"
                        : "Local Deterministic"}
                    </div>
                    {latencyMs !== null && (
                      <div className="mt-0.5 font-mono text-[10px] text-zinc-500">
                        Compiled in {latencyMs}ms
                      </div>
                    )}
                  </div>

                  <div className="rounded-lg border border-zinc-800/90 bg-zinc-950/70 p-2.5">
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                      Active Topology
                    </div>
                    <div className="mt-1 font-mono text-[11px] font-semibold text-zinc-100">
                      {blueprint.layoutMode}
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-zinc-400">
                      {blueprint.navigationMode} • {blueprint.density}
                    </div>
                  </div>
                </div>

                {fallbackReason && engine === "local-fallback" && (
                  <div className="rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono text-[10px] text-zinc-400">
                    Engine Note: {fallbackReason}
                  </div>
                )}
              </section>

              {/* Before vs After Metrics */}
              <section className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    Before vs. After Impact
                  </span>
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                    {cognitiveReductionPct > 0
                      ? `Cognitive Load -${cognitiveReductionPct}%`
                      : "Full Overview Parity"}
                  </span>
                </div>

                <div className="rounded-lg border border-zinc-800 bg-zinc-950/80 p-3 text-xs text-zinc-200">
                  {stageCount > 0 ? (
                    <span>
                      Reduced <strong>{baselineCount} widgets</strong> &rarr;{" "}
                      <strong className="text-emerald-300">
                        {stageCount} focused stages
                      </strong>{" "}
                      ({activeCount} active widgets • {hiddenCount} pruned)
                    </span>
                  ) : (
                    <span>
                      Adjusted <strong>{baselineCount} baseline widgets</strong>{" "}
                      &rarr;{" "}
                      <strong className="text-emerald-300">
                        {activeCount} visible
                      </strong>{" "}
                      ({hiddenCount} pruned from viewport)
                    </span>
                  )}
                </div>

                <p className="leading-relaxed text-zinc-400">
                  {blueprint.adaptationSummary}
                </p>
              </section>

              {/* Ranked Visible Widgets */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    <Layers className="h-3.5 w-3.5 text-emerald-400" />
                    Ranked Active Widgets ({activeCount})
                  </span>
                  <span className="font-mono text-[10px] text-zinc-500">
                    Sorted by Priority
                  </span>
                </div>

                <div className="space-y-1.5">
                  {blueprint.visibleWidgets.map((w, idx) => {
                    const title = isRegisteredWidgetId(w.id)
                      ? WIDGET_CATALOG[w.id].title
                      : w.id;
                    const isPinned = preferences.pinnedWidgetIds.includes(w.id);
                    const isDownvoted = preferences.downvotedWidgetIds.includes(
                      w.id
                    );
                    const score = preferences.widgetFeedbackScores[w.id] ?? 0;

                    return (
                      <div
                        key={w.id}
                        className="rounded-lg border border-zinc-800/90 bg-zinc-900/60 p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="font-mono text-[10px] text-zinc-500">
                              #{idx + 1}
                            </span>
                            <span className="truncate font-semibold text-zinc-100">
                              {title}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1 font-mono text-[10px]">
                            {isPinned && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-300">
                                <ArrowUp className="h-2.5 w-2.5" />
                                +3 Pin
                              </span>
                            )}
                            {isDownvoted && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-amber-300">
                                <ArrowDown className="h-2.5 w-2.5" />
                                -3 Vote
                              </span>
                            )}
                            {!isPinned && !isDownvoted && score > 0 && (
                              <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-sky-300">
                                +{score}
                              </span>
                            )}
                            <span className="rounded border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-zinc-200">
                              P{w.priority} • {w.variant}
                            </span>
                          </div>
                        </div>
                        <div className="mt-1 text-[11px] leading-snug text-zinc-400">
                          {w.reason}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Pruned / Hidden Widgets */}
              {blueprint.hiddenWidgetIds.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    <EyeOff className="h-3.5 w-3.5 text-zinc-500" />
                    Hidden to Reduce Noise ({hiddenCount})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {blueprint.hiddenWidgetIds.map((id) => {
                      const title = isRegisteredWidgetId(id)
                        ? WIDGET_CATALOG[id].title
                        : id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onPinWidget(id)}
                          title="Pin (+3) to restore this widget immediately"
                          className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900/70 px-2 py-1 text-[11px] text-zinc-400 transition hover:border-emerald-500/40 hover:text-emerald-300"
                        >
                          <Pin className="h-3 w-3" />
                          {title}
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Learned User Preferences */}
              <section className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    Learned User Preferences
                  </span>
                  <span className="font-mono text-[10px] text-zinc-500">
                    Synced JSON + localStorage
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                  <div className="rounded border border-zinc-800 bg-zinc-950/70 p-2">
                    <div className="flex items-center gap-1 text-[10px] text-zinc-500">
                      <Pin className="h-3 w-3 text-emerald-400" /> Pinned (+3)
                    </div>
                    <div className="mt-1 text-zinc-200">
                      {preferences.pinnedWidgetIds.length > 0
                        ? preferences.pinnedWidgetIds.join(", ")
                        : "None"}
                    </div>
                  </div>
                  <div className="rounded border border-zinc-800 bg-zinc-950/70 p-2">
                    <div className="flex items-center gap-1 text-[10px] text-zinc-500">
                      <ThumbsDown className="h-3 w-3 text-amber-400" />{" "}
                      Deprioritized (-3)
                    </div>
                    <div className="mt-1 text-zinc-200">
                      {preferences.downvotedWidgetIds.length +
                        preferences.dismissedWidgetIds.length >
                      0
                        ? [
                            ...preferences.downvotedWidgetIds,
                            ...preferences.dismissedWidgetIds,
                          ].join(", ")
                        : "None"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded border border-zinc-800 bg-zinc-950/70 px-2.5 py-2 font-mono text-[11px]">
                  <span className="text-zinc-400">Preferred Density</span>
                  <span className="text-zinc-200">
                    {preferences.preferredDensity ?? "auto"}
                  </span>
                </div>

                {preferences.intentHistory.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      <History className="h-3 w-3" />
                      Recent Intent History
                    </div>
                    {preferences.intentHistory.slice(0, 4).map((item, idx) => (
                      <div
                        key={`${item.timestamp}-${idx}`}
                        className="flex items-center justify-between rounded bg-zinc-950/60 px-2 py-1 text-[10px]"
                      >
                        <span className="truncate text-zinc-300">
                          {item.prompt}
                        </span>
                        <span className="ml-2 shrink-0 font-mono text-zinc-500">
                          {item.layoutMode}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

"use client";

import React, { useEffect, useRef } from "react";
import {
  Accessibility,
  AlertOctagon,
  Cpu,
  Laptop,
  Loader2,
  RotateCcw,
  Send,
  Smartphone,
  Sparkles,
  Tablet,
} from "lucide-react";
import {
  ActionUrgency,
  CompilerEngine,
  DensityMode,
  LayoutBlueprint,
  UserPreferences,
} from "@/types/morph";

export type DevicePreviewMode = "desktop" | "tablet" | "mobile";

export const DEVICE_PREVIEW_WIDTHS: Record<DevicePreviewMode, number> = {
  desktop: 1440,
  tablet: 900,
  mobile: 390,
};

export const INTENT_PRESETS: Array<{
  label: string;
  prompt: string;
  suggestedUrgency?: ActionUrgency;
  suggestedAccessibility?: boolean;
}> = [
  {
    label: "Full Overview (16)",
    prompt: "",
    suggestedUrgency: "normal",
    suggestedAccessibility: false,
  },
  {
    label: "Investigate Failed Tx",
    prompt: "Investigate today's failed transactions",
    suggestedUrgency: "high",
    suggestedAccessibility: false,
  },
  {
    label: "Live Outage War Room",
    prompt: "Live gateway outage / high urgency",
    suggestedUrgency: "critical",
    suggestedAccessibility: false,
  },
  {
    label: "Executive Revenue Brief",
    prompt: "Prepare executive revenue summary",
    suggestedUrgency: "normal",
    suggestedAccessibility: false,
  },
  {
    label: "Accessibility Focus",
    prompt: "Accessibility / simplified focus mode",
    suggestedUrgency: "normal",
    suggestedAccessibility: true,
  },
];

export interface IntentCommandBarProps {
  promptValue: string;
  onPromptChange: (value: string) => void;
  onSubmitIntent: (override?: {
    prompt?: string;
    urgencyLevel?: ActionUrgency;
    devicePreview?: DevicePreviewMode;
    accessibilityMode?: boolean;
  }) => void;
  urgencyLevel: ActionUrgency;
  onUrgencyChange: (level: ActionUrgency) => void;
  devicePreview: DevicePreviewMode;
  onDevicePreviewChange: (mode: DevicePreviewMode) => void;
  accessibilityMode: boolean;
  onAccessibilityToggle: () => void;
  onDensityOverride: (density: DensityMode | null) => void;
  onResetAdaptation: () => void;
  isCompiling: boolean;
  engine: CompilerEngine;
  latencyMs: number | null;
  blueprint: LayoutBlueprint;
  preferences: UserPreferences;
}

export function IntentCommandBar({
  promptValue,
  onPromptChange,
  onSubmitIntent,
  urgencyLevel,
  onUrgencyChange,
  devicePreview,
  onDevicePreviewChange,
  accessibilityMode,
  onAccessibilityToggle,
  onDensityOverride,
  onResetAdaptation,
  isCompiling,
  engine,
  latencyMs,
  blueprint,
  preferences,
}: IntentCommandBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitIntent();
  };

  const learnedCount =
    preferences.pinnedWidgetIds.length +
    preferences.downvotedWidgetIds.length +
    preferences.dismissedWidgetIds.length +
    (preferences.preferredDensity ? 1 : 0);

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/90 bg-zinc-950/90 backdrop-blur-xl">
      <div className="mx-auto max-w-[1600px] px-4 py-3 sm:px-6">
        {/* Top Row: Brand + Compiler Telemetry + Quick Context Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-300">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold tracking-tight text-zinc-100">
                  WebMorph
                </span>
                <span className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                  SNH-WD-02
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                    engine === "gemini"
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-sky-500/35 bg-sky-500/10 text-sky-300"
                  }`}
                >
                  <Cpu className="h-3 w-3" />
                  {engine === "gemini" ? "Gemini Structured AI" : "local-fallback"}
                  {latencyMs !== null ? ` • ${latencyMs}ms` : ""}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">
                Mode:{" "}
                <span className="font-mono text-zinc-200">
                  {blueprint.layoutMode}
                </span>{" "}
                • Nav:{" "}
                <span className="font-mono text-zinc-200">
                  {blueprint.navigationMode}
                </span>{" "}
                • Confidence:{" "}
                <span className="font-mono text-emerald-300">
                  {Math.round(blueprint.confidence * 100)}%
                </span>
              </p>
            </div>
          </div>

          {/* Context Toggles: Urgency, Device Preview, Accessibility, Learned Density */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Urgency Toggle */}
            <div
              role="group"
              aria-label="Urgency level"
              className="flex items-center rounded-lg border border-zinc-800 bg-zinc-900/90 p-0.5"
            >
              {(["normal", "high", "critical"] as const).map((level) => {
                const active = urgencyLevel === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => onUrgencyChange(level)}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition ${
                      active
                        ? level === "critical"
                          ? "bg-rose-500 text-white"
                          : level === "high"
                          ? "bg-amber-500/25 text-amber-200"
                          : "bg-zinc-800 text-zinc-100"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {level === "critical" && <AlertOctagon className="h-3 w-3" />}
                    {level}
                  </button>
                );
              })}
            </div>

            {/* Device Preview Toggle */}
            <div
              role="group"
              aria-label="Device preview"
              className="flex items-center rounded-lg border border-zinc-800 bg-zinc-900/90 p-0.5"
            >
              <button
                type="button"
                title="Desktop Viewport (1440px)"
                onClick={() => onDevicePreviewChange("desktop")}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] transition ${
                  devicePreview === "desktop"
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Laptop className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Desktop</span>
              </button>
              <button
                type="button"
                title="Tablet Viewport (900px)"
                onClick={() => onDevicePreviewChange("tablet")}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] transition ${
                  devicePreview === "tablet"
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Tablet className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Tablet</span>
              </button>
              <button
                type="button"
                title="Mobile Viewport (390px)"
                onClick={() => onDevicePreviewChange("mobile")}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] transition ${
                  devicePreview === "mobile"
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Mobile</span>
              </button>
            </div>

            {/* Accessibility Toggle */}
            <button
              type="button"
              onClick={onAccessibilityToggle}
              aria-pressed={accessibilityMode}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                accessibilityMode
                  ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-200"
                  : "border-zinc-800 bg-zinc-900/90 text-zinc-300 hover:border-zinc-700"
              }`}
            >
              <Accessibility className="h-3.5 w-3.5" />
              Accessibility
            </button>

            {/* Density Override Selector */}
            <select
              id="density-preference-select"
              name="preferredDensity"
              aria-label="Density preference override"
              value={preferences.preferredDensity ?? ""}
              onChange={(e) => {
                const val = e.target.value as DensityMode | "";
                onDensityOverride(val === "" ? null : val);
              }}
              className="rounded-lg border border-zinc-800 bg-zinc-900/90 px-2 py-1.5 text-[11px] text-zinc-300 focus:border-emerald-500/50 focus:outline-none"
            >
              <option value="">Density: Auto ({blueprint.density})</option>
              <option value="compact">Density: Compact</option>
              <option value="comfortable">Density: Comfortable</option>
              <option value="spacious">Density: Spacious</option>
            </select>

            {learnedCount > 0 && (
              <button
                type="button"
                onClick={onResetAdaptation}
                title="Reset learned pins, downvotes, and density overrides"
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-[11px] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
              >
                <RotateCcw className="h-3 w-3" />
                Reset ({learnedCount})
              </button>
            )}
          </div>
        </div>

        {/* Natural-Language Intent Command Input */}
        <form onSubmit={handleFormSubmit} className="mt-3 flex gap-2">
          <div className="relative flex-1">
            <input
              ref={inputRef}
              id="intent-command-input"
              name="intentPrompt"
              type="text"
              value={promptValue}
              onChange={(e) => onPromptChange(e.target.value)}
              placeholder='Describe your operational intent (e.g., "Investigate today&apos;s failed transactions" or "Live gateway outage") — Ctrl+K'
              className={`w-full rounded-lg border border-zinc-800 bg-zinc-900/80 pl-3.5 pr-16 text-zinc-100 placeholder-zinc-500 transition focus:border-emerald-500/60 focus:bg-zinc-900 focus:outline-none ${
                accessibilityMode ? "min-h-12 text-base" : "h-10 text-sm"
              }`}
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-zinc-700/80 bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
              ⌘K
            </span>
          </div>

          <button
            type="submit"
            disabled={isCompiling}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-500 font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60 ${
              accessibilityMode ? "min-h-12 px-5 text-base" : "h-10 px-4 text-xs"
            }`}
          >
            {isCompiling ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Morphing...
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                Morph UI
              </>
            )}
          </button>
        </form>

        {/* Quick Intent Presets */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] text-zinc-500">Quick Intents:</span>
          {INTENT_PRESETS.map((preset) => {
            const isActive =
              (preset.prompt === "" && blueprint.layoutMode === "overview-grid") ||
              (preset.prompt !== "" &&
                promptValue.trim().toLowerCase() ===
                  preset.prompt.toLowerCase());
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  onSubmitIntent({
                    prompt: preset.prompt,
                    urgencyLevel: preset.suggestedUrgency ?? "normal",
                    accessibilityMode: preset.suggestedAccessibility ?? false,
                  })
                }
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                  isActive
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200"
                    : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}

"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  ChevronUp,
  Columns2,
  Eye,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import { ActionUrgency, LayoutMode } from "@/types/morph";

export interface DemoPresetAction {
  id: string;
  label: string;
  mode: LayoutMode;
  prompt: string;
  urgencyLevel: ActionUrgency;
  accessibilityMode: boolean;
}

export const DEMO_BAR_PRESETS: DemoPresetAction[] = [
  {
    id: "demo-reset",
    label: "Reset: 16-Widget Chaos",
    mode: "overview-grid",
    prompt: "",
    urgencyLevel: "normal",
    accessibilityMode: false,
  },
  {
    id: "demo-investigate",
    label: "Investigate Failed Transactions",
    mode: "investigation-flow",
    prompt: "Investigate today's failed transactions",
    urgencyLevel: "high",
    accessibilityMode: false,
  },
  {
    id: "demo-outage",
    label: "Simulate Gateway Outage (Urgent)",
    mode: "incident-war-room",
    prompt: "Live gateway outage / high urgency",
    urgencyLevel: "critical",
    accessibilityMode: false,
  },
  {
    id: "demo-exec",
    label: "Executive Summary",
    mode: "executive-brief",
    prompt: "Prepare executive revenue summary",
    urgencyLevel: "normal",
    accessibilityMode: false,
  },
  {
    id: "demo-a11y",
    label: "Accessibility Focus Mode",
    mode: "accessibility-wizard",
    prompt: "Accessibility / simplified focus mode",
    urgencyLevel: "normal",
    accessibilityMode: true,
  },
];

export interface HackathonDemoBarProps {
  activeLayoutMode: LayoutMode;
  compareMode: boolean;
  onToggleCompare: () => void;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
  onSelectPreset: (preset: DemoPresetAction) => void;
}

export function HackathonDemoBar({
  activeLayoutMode,
  compareMode,
  onToggleCompare,
  inspectorOpen,
  onToggleInspector,
  onSelectPreset,
}: HackathonDemoBarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex justify-center px-3">
      <motion.div
        layout
        transition={{ type: "spring", stiffness: 360, damping: 32 }}
        className="pointer-events-auto max-w-full rounded-2xl border border-zinc-700/80 bg-zinc-950/95 px-3 py-2 shadow-2xl shadow-black/80 backdrop-blur-xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
              <PlayCircle className="h-3 w-3" />
              DEMO DECK
            </span>

            <button
              type="button"
              onClick={onToggleCompare}
              aria-pressed={compareMode}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                compareMode
                  ? "border-sky-500/60 bg-sky-500/20 text-sky-200"
                  : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
              Compare Before/After
            </button>

            <button
              type="button"
              onClick={onToggleInspector}
              aria-pressed={inspectorOpen}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                inspectorOpen
                  ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-200"
                  : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              Why Morphed?
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand demo presets" : "Collapse demo presets"}
            className="inline-flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
          >
            {collapsed ? (
              <>
                <Sparkles className="h-3 w-3 text-emerald-400" />
                <span>Presets</span>
                <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                <span>Hide</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>

        <AnimatePresence initial={false}>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-zinc-800/80 pt-2">
                {DEMO_BAR_PRESETS.map((preset) => {
                  const isActive = activeLayoutMode === preset.mode;
                  const isOutage = preset.mode === "incident-war-room";
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset)}
                      className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                        isActive
                          ? isOutage
                            ? "border-rose-500/60 bg-rose-500/20 text-rose-200"
                            : "border-emerald-500/60 bg-emerald-500/20 text-emerald-200"
                          : "border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-800"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

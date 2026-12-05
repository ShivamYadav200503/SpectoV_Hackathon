"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Filter,
  Globe2,
  Layers,
  Play,
  RefreshCw,
  RotateCcw,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  TrendingUp,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AFFECTED_MERCHANTS,
  AffectedMerchant,
  FailureCode,
  GATEWAY_HEALTH,
  getLogsForTransaction,
  LATENCY_METRICS,
  MOCK_OPS_DATA,
  PaymentTransaction,
  RESOLUTION_PLAYBOOKS,
  REVENUE_KPIS,
  ROOT_CAUSES,
  RootCauseTelemetry,
  SYSTEM_LOGS,
  TRANSACTIONS,
} from "@/data/mockOpsData";
import { KnownWidgetId, LayoutMode, WidgetVariant } from "@/types/morph";

export interface OpsSimulationState {
  failoverApplied: boolean;
  traBypassEnabled: boolean;
  retryBatchExecuted: boolean;
  notifiedMerchantIds: string[];
  executedPlaybookIds: string[];
  actionLog: Array<{ id: string; timestamp: string; message: string }>;
}

export interface OpsFilterContext {
  selectedTransactionId: string | null;
  selectedRootCauseId: string | null;
  selectedMerchantId: string | null;
  selectedFailureCode: FailureCode | "ALL";
  onSelectTransaction: (tx: PaymentTransaction | null) => void;
  onSelectRootCause: (rcId: string | null) => void;
  onSelectMerchant: (merchantId: string | null) => void;
  onSelectFailureCode: (code: FailureCode | "ALL") => void;
  simulation: OpsSimulationState;
  onTriggerFailover: () => void;
  onToggleTraBypass: () => void;
  onRunRetryBatch: () => void;
  onNotifyMerchants: (merchantIds?: string[]) => void;
  onExecutePlaybook: (playbookId: string) => void;
  onResetSimulation: () => void;
}

export interface WidgetRenderProps {
  widgetId: KnownWidgetId;
  variant: WidgetVariant;
  layoutMode: LayoutMode;
  isAccessibilityMode: boolean;
  activeStageIndex?: number;
  onAdvanceWizardStep?: () => void;
  ops: OpsFilterContext;
}

const emptySubscribe = () => () => {};

function useClientMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

function formatUsd(amount: number, compact = false): string {
  if (compact) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      notation: "compact",
      maximumFractionDigits: 2,
    }).format(amount);
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

function failureBadgeStyle(code: FailureCode | null): string {
  switch (code) {
    case "GATEWAY_TIMEOUT":
      return "bg-rose-500/15 text-rose-300 border-rose-500/30";
    case "3DS_AUTH_FAILED":
      return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    case "ISSUER_UNAVAILABLE":
      return "bg-sky-500/15 text-sky-300 border-sky-500/30";
    case "RISK_HOLD":
      return "bg-violet-500/15 text-violet-300 border-violet-500/30";
    case "INSUFFICIENT_FUNDS":
      return "bg-zinc-700/40 text-zinc-300 border-zinc-600/40";
    default:
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
  }
}

function severityStyle(severity: "critical" | "high" | "medium" | "low"): string {
  switch (severity) {
    case "critical":
      return "bg-rose-500/15 text-rose-300 border-rose-500/35";
    case "high":
      return "bg-amber-500/15 text-amber-300 border-amber-500/35";
    case "medium":
      return "bg-sky-500/15 text-sky-300 border-sky-500/35";
    default:
      return "bg-zinc-800 text-zinc-300 border-zinc-700";
  }
}

function getEffectiveMetrics(sim: OpsSimulationState) {
  let authRate = REVENUE_KPIS.globalAuthRatePct;
  let revenueAtRisk = REVENUE_KPIS.revenueAtRiskUsd;
  let p95Latency = REVENUE_KPIS.p95LatencyMs;
  let avgLatency = REVENUE_KPIS.avgGatewayLatencyMs;
  let failedTx = REVENUE_KPIS.failedTxLastHour;

  if (sim.failoverApplied) {
    authRate += 11.4;
    revenueAtRisk -= 197650;
    p95Latency = 345;
    avgLatency = 218;
    failedTx -= 284;
  }
  if (sim.traBypassEnabled) {
    authRate += 1.6;
    revenueAtRisk -= 24800;
    failedTx -= 74;
  }
  if (sim.retryBatchExecuted) {
    authRate += 0.4;
    revenueAtRisk = Math.max(6800, revenueAtRisk - 18500);
    failedTx = Math.max(26, failedTx - 42);
  }

  return {
    authRate: Math.min(97.8, Number(authRate.toFixed(1))),
    revenueAtRisk: Math.max(0, revenueAtRisk),
    p95Latency,
    avgLatency,
    failedTx: Math.max(0, failedTx),
    recoveredUsd: REVENUE_KPIS.revenueAtRiskUsd - Math.max(0, revenueAtRisk),
  };
}

/**
 * 1. revenue-kpi-strip: Gross Volume, Success Rate, Failed Tx Count, Avg Latency
 */
function RevenueKpiStripWidget({
  variant,
  isAccessibilityMode,
  ops,
}: WidgetRenderProps) {
  const effective = getEffectiveMetrics(ops.simulation);
  const delta = Number(
    (effective.authRate - REVENUE_KPIS.baselineAuthRatePct).toFixed(1)
  );
  const isRecovered = effective.authRate >= 95;

  const cards = [
    {
      label: "Gross Volume (24h)",
      value: formatUsd(REVENUE_KPIS.grossVolume24hUsd, true),
      sub: `${formatUsd(REVENUE_KPIS.hourlyRunRateUsd, true)}/hr run rate`,
      accent: "text-emerald-300",
      border: "border-zinc-800",
    },
    {
      label: "Success / Auth Rate",
      value: `${effective.authRate}%`,
      sub: `${delta >= 0 ? "+" : ""}${delta} pts vs ${REVENUE_KPIS.baselineAuthRatePct}% baseline`,
      accent: isRecovered ? "text-emerald-300" : "text-rose-300",
      border: isRecovered ? "border-emerald-500/30" : "border-rose-500/30",
    },
    {
      label: "Failed Tx (1h)",
      value: String(effective.failedTx),
      sub: `${formatUsd(effective.revenueAtRisk, true)} at risk`,
      accent: effective.failedTx > 100 ? "text-amber-300" : "text-emerald-300",
      border: "border-zinc-800",
    },
    {
      label: "Avg / p95 Latency",
      value: `${effective.avgLatency} ms`,
      sub: `p95 ${effective.p95Latency.toLocaleString()} ms`,
      accent: effective.p95Latency > 1000 ? "text-rose-300" : "text-emerald-300",
      border: "border-zinc-800",
    },
  ];

  const visibleCards = variant === "compact" ? cards.slice(0, 4) : cards;

  return (
    <div className="space-y-3">
      <div
        className={`grid gap-2.5 ${
          variant === "compact"
            ? "grid-cols-2 lg:grid-cols-4"
            : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        }`}
      >
        {visibleCards.map((card) => (
          <div
            key={card.label}
            className={`rounded-lg border ${card.border} bg-zinc-950/70 ${
              isAccessibilityMode ? "p-4" : variant === "compact" ? "p-2.5" : "p-3.5"
            }`}
          >
            <div
              className={`${
                isAccessibilityMode ? "text-sm" : "text-[11px]"
              } font-medium uppercase tracking-wider text-zinc-400`}
            >
              {card.label}
            </div>
            <div
              className={`mt-1 font-mono font-semibold tabular-nums ${card.accent} ${
                isAccessibilityMode
                  ? "text-2xl"
                  : variant === "compact"
                  ? "text-lg"
                  : "text-xl"
              }`}
            >
              {card.value}
            </div>
            {variant !== "compact" && (
              <div
                className={`mt-1 ${
                  isAccessibilityMode ? "text-sm" : "text-xs"
                } text-zinc-400`}
              >
                {card.sub}
              </div>
            )}
          </div>
        ))}
      </div>

      {variant === "expanded" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-950/60 px-3.5 py-2.5 text-xs text-zinc-300">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            <span>
              Recoverable Checkout Pipeline:{" "}
              <strong className="font-mono text-emerald-300">
                {formatUsd(REVENUE_KPIS.recoverableRevenueUsd)}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-zinc-400">
            <span>Recovered so far: {formatUsd(effective.recoveredUsd)}</span>
            <span>Active Incidents: {REVENUE_KPIS.activeIncidentsCount}</span>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * 2. critical-incident-banner: Live severity alert & blast radius summary
 */
function CriticalIncidentBannerWidget({
  variant,
  isAccessibilityMode,
  ops,
}: WidgetRenderProps) {
  const effective = getEffectiveMetrics(ops.simulation);
  const mitigated = ops.simulation.failoverApplied;

  return (
    <div
      className={`rounded-lg border transition-colors ${
        mitigated
          ? "border-emerald-500/40 bg-emerald-950/20"
          : "border-rose-500/45 bg-rose-950/25"
      } ${isAccessibilityMode ? "p-4" : variant === "compact" ? "p-2.5" : "p-3.5"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          {mitigated ? (
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          ) : (
            <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                  mitigated
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : "border-rose-500/40 bg-rose-500/20 text-rose-200"
                }`}
              >
                {MOCK_OPS_DATA.incidentId} • {mitigated ? "MITIGATING" : "SEV-1 CRITICAL"}
              </span>
              <span
                className={`font-semibold text-zinc-100 ${
                  isAccessibilityMode ? "text-base" : "text-sm"
                }`}
              >
                {mitigated
                  ? "EU-West Failover Active — Traffic rerouted to checkout-eu-central-1"
                  : MOCK_OPS_DATA.incidentHeadline}
              </span>
            </div>
            {variant !== "compact" && (
              <p className="mt-1 text-xs text-zinc-300">
                {mitigated
                  ? `p95 latency stabilized at ${effective.p95Latency}ms; recovered ${formatUsd(effective.recoveredUsd)}/hr run rate.`
                  : `Burn rate ${formatUsd(REVENUE_KPIS.estimatedLossPerMinUsd)}/min across NordicAir Bookings & Veloce Commerce EU. TLS pool saturated on fra-edge-04.`}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!mitigated ? (
            <button
              type="button"
              onClick={ops.onTriggerFailover}
              className={`inline-flex items-center gap-1.5 rounded-md bg-rose-500 font-medium text-white shadow-sm transition hover:bg-rose-400 ${
                isAccessibilityMode ? "min-h-11 px-4 text-sm" : "px-3 py-1.5 text-xs"
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              Drain EU-West Now
            </button>
          ) : (
            <button
              type="button"
              onClick={ops.onResetSimulation}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Incident State
            </button>
          )}
        </div>
      </div>

      {variant === "expanded" && (
        <div className="mt-3 grid grid-cols-1 gap-2 border-t border-zinc-800/70 pt-3 sm:grid-cols-3">
          {ROOT_CAUSES.slice(0, 3).map((rc) => (
            <button
              key={rc.id}
              type="button"
              onClick={() =>
                ops.onSelectRootCause(
                  ops.selectedRootCauseId === rc.id ? null : rc.id
                )
              }
              className={`rounded border px-2.5 py-2 text-left text-xs transition ${
                ops.selectedRootCauseId === rc.id
                  ? "border-sky-500/60 bg-sky-500/10"
                  : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[11px] text-zinc-400">
                  {rc.gatewayNode}
                </span>
                <span
                  className={`rounded border px-1 py-0.5 text-[10px] uppercase ${severityStyle(
                    rc.severity
                  )}`}
                >
                  {rc.severity}
                </span>
              </div>
              <div className="mt-1 font-medium text-zinc-200">{rc.title}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * 3. one-click-failover-controls: One-Click Resolution Panel (retry batch, switch gateway, notify merchant)
 */
function OneClickFailoverControlsWidget({
  variant,
  isAccessibilityMode,
  ops,
}: WidgetRenderProps) {
  const { failoverApplied, traBypassEnabled, retryBatchExecuted, notifiedMerchantIds } =
    ops.simulation;

  const btnBase = isAccessibilityMode
    ? "min-h-12 px-4 py-3 text-sm"
    : variant === "compact"
    ? "px-2.5 py-1.5 text-xs"
    : "px-3 py-2 text-xs";

  return (
    <div className="space-y-3">
      <div
        className={`grid gap-2 ${
          variant === "compact"
            ? "grid-cols-2"
            : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        }`}
      >
        <button
          type="button"
          onClick={ops.onTriggerFailover}
          disabled={failoverApplied}
          className={`flex items-center justify-between gap-2 rounded-lg border font-medium transition ${btnBase} ${
            failoverApplied
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              : "border-rose-500/45 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25"
          }`}
        >
          <span className="flex items-center gap-2 text-left">
            <Zap className="h-4 w-4 shrink-0" />
            <span>
              {failoverApplied
                ? "Gateway Switched (Checkout EU)"
                : "Switch Gateway -> Checkout EU"}
            </span>
          </span>
          {failoverApplied && <CheckCircle2 className="h-4 w-4 shrink-0" />}
        </button>

        <button
          type="button"
          onClick={ops.onRunRetryBatch}
          disabled={retryBatchExecuted}
          className={`flex items-center justify-between gap-2 rounded-lg border font-medium transition ${btnBase} ${
            retryBatchExecuted
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              : "border-amber-500/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20"
          }`}
        >
          <span className="flex items-center gap-2 text-left">
            <RefreshCw className="h-4 w-4 shrink-0" />
            <span>
              {retryBatchExecuted
                ? "Retry Batch Dispatched (381)"
                : "Retry Failed Batch (381 tx)"}
            </span>
          </span>
          {retryBatchExecuted && <CheckCircle2 className="h-4 w-4 shrink-0" />}
        </button>

        <button
          type="button"
          onClick={ops.onToggleTraBypass}
          className={`flex items-center justify-between gap-2 rounded-lg border font-medium transition ${btnBase} ${
            traBypassEnabled
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-600 hover:bg-zinc-800"
          }`}
        >
          <span className="flex items-center gap-2 text-left">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>
              {traBypassEnabled
                ? "3DS2 TRA Exemption Active"
                : "Enable 3DS2 TRA Bypass"}
            </span>
          </span>
          {traBypassEnabled && <CheckCircle2 className="h-4 w-4 shrink-0" />}
        </button>

        <button
          type="button"
          onClick={() => ops.onNotifyMerchants(["mrc_nordic_air", "mrc_veloce_retail"])}
          disabled={notifiedMerchantIds.length >= 2}
          className={`flex items-center justify-between gap-2 rounded-lg border font-medium transition ${btnBase} ${
            notifiedMerchantIds.length >= 2
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-600 hover:bg-zinc-800"
          }`}
        >
          <span className="flex items-center gap-2 text-left">
            <Bell className="h-4 w-4 shrink-0" />
            <span>
              {notifiedMerchantIds.length >= 2
                ? "Merchants Notified"
                : "Notify Impacted Merchants"}
            </span>
          </span>
          {notifiedMerchantIds.length >= 2 && (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
        </button>
      </div>

      {variant === "expanded" && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-950/75 p-3 text-xs">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="font-mono uppercase tracking-wider">
              Traffic Weight Allocation Preview
            </span>
            <span className="font-mono text-emerald-400">
              {failoverApplied ? "Recovery Projected: +$197,650/hr" : "Ready for execution"}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {GATEWAY_HEALTH.map((gw) => {
              const share =
                failoverApplied && gw.gatewayNode === "adyen-eu-west-1"
                  ? 5
                  : failoverApplied && gw.gatewayNode === "checkout-eu-central-1"
                  ? 55
                  : gw.activeTrafficSharePct;
              return (
                <div
                  key={gw.gatewayNode}
                  className="rounded border border-zinc-800/80 bg-zinc-900/60 px-2.5 py-2"
                >
                  <div className="truncate font-mono text-[11px] text-zinc-300">
                    {gw.gatewayNode}
                  </div>
                  <div className="mt-1 flex items-center justify-between font-mono text-xs">
                    <span className="text-zinc-400">Share</span>
                    <span className="font-semibold text-zinc-100">{share}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * 4. failed-transactions-table: Clickable rows that filter Root Cause & Related Events
 */
function FailedTransactionsTableWidget({
  variant,
  isAccessibilityMode,
  ops,
}: WidgetRenderProps) {
  const filterCodes: Array<FailureCode | "ALL"> = [
    "ALL",
    "GATEWAY_TIMEOUT",
    "3DS_AUTH_FAILED",
    "ISSUER_UNAVAILABLE",
    "INSUFFICIENT_FUNDS",
  ];

  const filteredTx = useMemo(() => {
    return TRANSACTIONS.filter((tx) => {
      if (tx.status === "SUCCEEDED" && variant !== "expanded") return false;
      if (
        ops.selectedFailureCode !== "ALL" &&
        tx.failureCode !== ops.selectedFailureCode
      ) {
        return false;
      }
      if (ops.selectedRootCauseId && tx.rootCauseId !== ops.selectedRootCauseId) {
        return false;
      }
      if (ops.selectedMerchantId && tx.merchantId !== ops.selectedMerchantId) {
        return false;
      }
      return true;
    });
  }, [
    ops.selectedFailureCode,
    ops.selectedRootCauseId,
    ops.selectedMerchantId,
    variant,
  ]);

  const maxRows = variant === "compact" ? 4 : variant === "expanded" ? 12 : 7;
  const rows = filteredTx.slice(0, maxRows);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterCodes.map((code) => {
            const active = ops.selectedFailureCode === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => ops.onSelectFailureCode(code)}
                className={`rounded border px-2 py-1 font-mono text-[11px] transition ${
                  active
                    ? "border-sky-500/60 bg-sky-500/15 text-sky-200"
                    : "border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                {code === "ALL" ? "All Failures" : code}
              </button>
            );
          })}
        </div>

        {(ops.selectedTransactionId ||
          ops.selectedRootCauseId ||
          ops.selectedMerchantId) && (
          <button
            type="button"
            onClick={() => {
              ops.onSelectTransaction(null);
              ops.onSelectRootCause(null);
              ops.onSelectMerchant(null);
              ops.onSelectFailureCode("ALL");
            }}
            className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800"
          >
            <Filter className="h-3 w-3" />
            Clear Selection
          </button>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border border-zinc-800/90 bg-zinc-950/70">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-zinc-800 bg-zinc-900/70 text-[11px] uppercase tracking-wider text-zinc-400">
            <tr>
              <th className="px-3 py-2">Tx / Trace</th>
              <th className="px-3 py-2">Merchant</th>
              <th className="px-3 py-2">Code</th>
              <th className="px-3 py-2 text-right">Amount</th>
              {variant !== "compact" && <th className="px-3 py-2">Gateway</th>}
              {variant === "expanded" && <th className="px-3 py-2">3DS / Retry</th>}
              <th className="px-3 py-2 text-right">Latency</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {rows.map((tx) => {
              const selected = ops.selectedTransactionId === tx.id;
              return (
                <tr
                  key={tx.id}
                  onClick={() =>
                    ops.onSelectTransaction(selected ? null : tx)
                  }
                  className={`cursor-pointer transition ${
                    selected
                      ? "bg-sky-500/15 text-zinc-100"
                      : "hover:bg-zinc-900/70 text-zinc-300"
                  }`}
                >
                  <td className={`px-3 ${isAccessibilityMode ? "py-3" : "py-2"} font-mono`}>
                    <div className="font-medium text-zinc-100">{tx.id}</div>
                    <div className="text-[10px] text-zinc-500">{tx.traceId}</div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="font-medium text-zinc-200">{tx.merchantName}</div>
                    {variant === "expanded" && (
                      <div className="text-[11px] text-zinc-500">
                        {tx.cardBrand} •••• {tx.cardLast4} ({tx.customerCountry})
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`inline-block rounded border px-1.5 py-0.5 font-mono text-[10px] ${failureBadgeStyle(
                        tx.failureCode
                      )}`}
                    >
                      {tx.failureCode ?? "SUCCEEDED"}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-zinc-200">
                    {formatUsd(tx.amountUsd)}
                  </td>
                  {variant !== "compact" && (
                    <td className="px-3 py-2 font-mono text-[11px] text-zinc-400">
                      {tx.gatewayNode}
                    </td>
                  )}
                  {variant === "expanded" && (
                    <td className="px-3 py-2 text-[11px] text-zinc-400">
                      <span>{tx.threeDsStatus}</span>
                      <span className="mx-1 text-zinc-600">•</span>
                      <span
                        className={
                          tx.retryEligible ? "text-emerald-400" : "text-zinc-500"
                        }
                      >
                        {tx.retryEligible ? "retryable" : "hard"}
                      </span>
                    </td>
                  )}
                  <td
                    className={`px-3 py-2 text-right font-mono tabular-nums ${
                      tx.latencyMs >= 3500
                        ? "text-rose-300"
                        : tx.latencyMs >= 1500
                        ? "text-amber-300"
                        : "text-zinc-400"
                    }`}
                  >
                    {tx.latencyMs.toLocaleString()}ms
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-zinc-500">
                  No transactions match the current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-[11px] text-zinc-400">
        <span>
          Click any row to isolate correlated Root Cause & System Events.
        </span>
        <span className="font-mono">
          Showing {rows.length} of {filteredTx.length}
        </span>
      </div>
    </div>
  );
}

/**
 * 5. root-cause-diagnostics: Root Cause Analyzer (error code breakdown + stack trace)
 */
function RootCauseDiagnosticsWidget({
  variant,
  ops,
}: WidgetRenderProps) {
  const activeTx = TRANSACTIONS.find(
    (t) => t.id === ops.selectedTransactionId
  );
  const focusedRootCause: RootCauseTelemetry =
    ROOT_CAUSES.find((rc) => rc.id === ops.selectedRootCauseId) ??
    ROOT_CAUSES.find((rc) => rc.id === activeTx?.rootCauseId) ??
    ROOT_CAUSES[0];

  const items = variant === "compact" ? [focusedRootCause] : ROOT_CAUSES;

  return (
    <div className="space-y-2.5">
      <div className="space-y-2">
        {items.map((rc) => {
          const isFocused = rc.id === focusedRootCause.id;
          return (
            <div
              key={rc.id}
              onClick={() => ops.onSelectRootCause(rc.id)}
              className={`cursor-pointer rounded-lg border p-3 transition ${
                isFocused
                  ? "border-sky-500/50 bg-sky-950/20"
                  : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ${severityStyle(
                        rc.severity
                      )}`}
                    >
                      {rc.severity}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-400">
                      {rc.primaryFailureCode}
                    </span>
                    <span className="font-mono text-[11px] text-emerald-400">
                      {Math.round(rc.confidence * 100)}% conf
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-zinc-100">
                    {rc.title}
                  </div>
                </div>
                <span className="font-mono text-xs text-rose-300">
                  {rc.errorRatePct}% err
                </span>
              </div>

              {variant !== "compact" && (
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  {rc.summary}
                </p>
              )}

              {isFocused && variant !== "compact" && (
                <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {rc.telemetrySignals.map((sig) => (
                    <div
                      key={sig.metric}
                      className="rounded border border-zinc-800/80 bg-zinc-900/70 px-2 py-1.5"
                    >
                      <div className="text-[10px] text-zinc-400">{sig.metric}</div>
                      <div className="mt-0.5 font-mono text-xs font-semibold text-zinc-100">
                        {sig.observed}{" "}
                        <span className="text-[10px] text-rose-300">({sig.delta})</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {variant === "expanded" && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-[11px] text-zinc-300">
          <div className="mb-1.5 flex items-center gap-1.5 text-zinc-400">
            <Terminal className="h-3.5 w-3.5 text-sky-400" />
            <span>Diagnostic Stack Trace — {focusedRootCause.subsystem}</span>
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap leading-relaxed text-zinc-300">
{`[ERROR] ${focusedRootCause.detectedAt} node=${focusedRootCause.gatewayNode}
  at EgressTlsMux.acquireSocket (egress/tls-pool.ts:148:19)
  at AcquirerClient.authorize (acquirers/${focusedRootCause.gatewayNode}.ts:92:11)
  caused by: ${focusedRootCause.primaryFailureCode} (p95=${focusedRootCause.p95LatencyMs}ms, baseline=${focusedRootCause.baselineErrorRatePct}% err)
  -> recommended_playbook: ${focusedRootCause.recommendedPlaybookId}`}
          </pre>
        </div>
      )}
    </div>
  );
}

/**
 * 6. latency-telemetry-chart: Gateway Latency Trends & SLA Uptime Gauge
 */
function LatencyTelemetryChartWidget({ variant, ops }: WidgetRenderProps) {
  const mounted = useClientMounted();
  const effective = getEffectiveMetrics(ops.simulation);
  const slaFloor = 96.5;
  const slaHealthy = effective.authRate >= slaFloor;
  const chartHeight = variant === "compact" ? 135 : variant === "expanded" ? 235 : 185;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3 font-mono">
          <span className="text-zinc-400">
            p95:{" "}
            <strong
              className={
                effective.p95Latency > 1000 ? "text-rose-300" : "text-emerald-300"
              }
            >
              {effective.p95Latency.toLocaleString()}ms
            </strong>
          </span>
          <span className="text-zinc-400">
            SLA Floor: <strong className="text-zinc-200">{slaFloor}%</strong>
          </span>
        </div>
        <span
          className={`rounded border px-2 py-0.5 font-mono text-[11px] ${
            slaHealthy
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              : "border-rose-500/40 bg-rose-500/15 text-rose-300"
          }`}
        >
          SLA {slaHealthy ? "COMPLIANT" : "BREACH"} ({effective.authRate}%)
        </span>
      </div>

      {/* SLA Uptime Gauge Bar */}
      <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/70 p-2.5">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-zinc-400">
          <span>Global Authorization SLA Gauge</span>
          <span className="font-mono text-zinc-200">
            {effective.authRate}% / {REVENUE_KPIS.baselineAuthRatePct}% target
          </span>
        </div>
        <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              slaHealthy ? "bg-emerald-500" : "bg-rose-500"
            }`}
            style={{ width: `${Math.min(100, effective.authRate)}%` }}
          />
          <div
            title="96.5% SLA Threshold"
            className="absolute top-0 bottom-0 w-0.5 bg-amber-300"
            style={{ left: `${slaFloor}%` }}
          />
        </div>
      </div>

      <div style={{ height: chartHeight }} className="w-full min-w-0">
        {mounted ? (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <AreaChart
              data={LATENCY_METRICS}
              margin={{ top: 6, right: 8, left: -16, bottom: 0 }}
            >
              <defs>
                <linearGradient id="p95Grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="p50Grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis
                dataKey="timeLabel"
                stroke="#71717a"
                tick={{ fontSize: 10 }}
              />
              <YAxis stroke="#71717a" tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#09090b",
                  borderColor: "#27272a",
                  borderRadius: "8px",
                  fontSize: "11px",
                }}
              />
              <Area
                type="monotone"
                dataKey="p95Ms"
                name="p95 (ms)"
                stroke="#f43f5e"
                fill="url(#p95Grad)"
                strokeWidth={2}
              />
              {variant !== "compact" && (
                <Area
                  type="monotone"
                  dataKey="p50Ms"
                  name="p50 (ms)"
                  stroke="#38bdf8"
                  fill="url(#p50Grad)"
                  strokeWidth={1.5}
                />
              )}
              {variant === "expanded" && (
                <Line
                  type="monotone"
                  dataKey="p99Ms"
                  name="p99 (ms)"
                  stroke="#f59e0b"
                  dot={false}
                  strokeWidth={1.5}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full animate-pulse rounded-lg bg-zinc-900/50" />
        )}
      </div>
    </div>
  );
}

/**
 * 7. auth-rate-trend-chart: Hourly Volume & Authorization Recovery Trend
 */
function AuthRateTrendChartWidget({ variant, ops }: WidgetRenderProps) {
  const mounted = useClientMounted();
  const effective = getEffectiveMetrics(ops.simulation);
  const chartHeight = variant === "compact" ? 135 : variant === "expanded" ? 235 : 185;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-zinc-400">
          Throughput:{" "}
          <strong className="font-mono text-zinc-100">1,318 tx/min</strong>
        </span>
        <span className="font-mono text-emerald-300">
          Current Auth: {effective.authRate}%
        </span>
      </div>

      <div style={{ height: chartHeight }} className="w-full min-w-0">
        {mounted ? (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <ComposedChart
              data={LATENCY_METRICS}
              margin={{ top: 6, right: 8, left: -16, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis
                dataKey="timeLabel"
                stroke="#71717a"
                tick={{ fontSize: 10 }}
              />
              <YAxis
                yAxisId="left"
                stroke="#71717a"
                tick={{ fontSize: 10 }}
                domain={[70, 100]}
              />
              {variant !== "compact" && (
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="#71717a"
                  tick={{ fontSize: 10 }}
                />
              )}
              <Tooltip
                contentStyle={{
                  backgroundColor: "#09090b",
                  borderColor: "#27272a",
                  borderRadius: "8px",
                  fontSize: "11px",
                }}
              />
              {variant !== "compact" && (
                <Bar
                  yAxisId="right"
                  dataKey="txPerMin"
                  name="Tx/min"
                  fill="#27272a"
                  radius={[3, 3, 0, 0]}
                />
              )}
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="authRatePct"
                name="Auth Rate %"
                stroke="#10b981"
                strokeWidth={2}
                dot={{ r: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full animate-pulse rounded-lg bg-zinc-900/50" />
        )}
      </div>
    </div>
  );
}

/**
 * 8. correlated-log-stream: Related System Events Timeline / Live Webhook Stream
 */
function CorrelatedLogStreamWidget({ variant, ops }: WidgetRenderProps) {
  const logs = useMemo(() => {
    const baseLogs = [...SYSTEM_LOGS];
    if (ops.selectedTransactionId) {
      const txLogs = getLogsForTransaction(ops.selectedTransactionId);
      if (txLogs.length > 0) return txLogs;
    }
    if (ops.selectedRootCauseId) {
      return baseLogs.filter((l) => l.rootCauseId === ops.selectedRootCauseId);
    }
    if (ops.selectedMerchantId) {
      return baseLogs.filter((l) => l.merchantId === ops.selectedMerchantId);
    }
    return baseLogs;
  }, [
    ops.selectedTransactionId,
    ops.selectedRootCauseId,
    ops.selectedMerchantId,
  ]);

  const limit = variant === "compact" ? 4 : variant === "expanded" ? 12 : 7;
  const visibleLogs = logs.slice(0, limit);

  return (
    <div className="space-y-2">
      {ops.simulation.actionLog.length > 0 && (
        <div className="space-y-1">
          {ops.simulation.actionLog.slice(0, 2).map((act) => (
            <div
              key={act.id}
              className="flex items-center justify-between gap-2 rounded border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-[11px] text-emerald-200"
            >
              <span>[LIVE_ACTION] {act.message}</span>
              <span className="text-[10px] text-emerald-400">{act.timestamp}</span>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-1.5 font-mono text-xs">
        {visibleLogs.map((log) => (
          <div
            key={log.id}
            className="rounded-lg border border-zinc-800/80 bg-zinc-950/75 px-3 py-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                    log.level === "CRITICAL"
                      ? "bg-rose-500/20 text-rose-300"
                      : log.level === "ERROR"
                      ? "bg-amber-500/20 text-amber-300"
                      : log.level === "WARN"
                      ? "bg-sky-500/20 text-sky-300"
                      : "bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  {log.level}
                </span>
                <span className="text-[11px] font-semibold text-zinc-200">
                  {log.eventCode}
                </span>
                <span className="text-[10px] text-zinc-500">
                  {log.service} • {log.traceId}
                </span>
              </div>
              <span className="text-[10px] text-zinc-500">
                {log.durationMs}ms {log.httpStatus ? `• HTTP ${log.httpStatus}` : ""}
              </span>
            </div>
            <div className="mt-1 font-sans text-xs text-zinc-300">
              {log.message}
            </div>
            {variant === "expanded" && (
              <div className="mt-1.5 rounded bg-zinc-900/90 px-2 py-1 text-[10px] text-zinc-400">
                {JSON.stringify(log.metadata)}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * 9. affected-merchants-panel: Merchant Risk Queue & SLA Risk
 */
function AffectedMerchantsPanelWidget({ variant, ops }: WidgetRenderProps) {
  const limit = variant === "compact" ? 3 : AFFECTED_MERCHANTS.length;
  const merchants = AFFECTED_MERCHANTS.slice(0, limit);

  return (
    <div className="space-y-2">
      {merchants.map((m: AffectedMerchant) => {
        const selected = ops.selectedMerchantId === m.id;
        const notified = ops.simulation.notifiedMerchantIds.includes(m.id);
        return (
          <div
            key={m.id}
            onClick={() => ops.onSelectMerchant(selected ? null : m.id)}
            className={`cursor-pointer rounded-lg border p-2.5 transition ${
              selected
                ? "border-sky-500/60 bg-sky-500/10"
                : "border-zinc-800/90 bg-zinc-950/70 hover:border-zinc-700"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-zinc-100">
                    {m.name}
                  </span>
                  <span className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-[10px] text-zinc-400">
                    {m.tier}
                  </span>
                  {notified && (
                    <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300">
                      Notified
                    </span>
                  )}
                </div>
                {variant !== "compact" && (
                  <div className="mt-0.5 text-[11px] text-zinc-400">
                    {m.industry} • Owner: {m.accountOwner}
                  </div>
                )}
              </div>
              <div className="text-right font-mono">
                <div
                  className={`text-xs font-semibold ${
                    m.healthStatus === "critical"
                      ? "text-rose-300"
                      : m.healthStatus === "degraded"
                      ? "text-amber-300"
                      : "text-emerald-300"
                  }`}
                >
                  {m.authRatePct}% auth
                </div>
                <div className="text-[11px] text-zinc-400">
                  {formatUsd(m.revenueAtRiskUsd)} risk
                </div>
              </div>
            </div>
            {variant === "expanded" && (
              <div className="mt-2 flex items-center justify-between border-t border-zinc-800/70 pt-1.5 text-[11px] text-zinc-400">
                <span>
                  SLA Floor: {m.slaThresholdPct}% • Failed: {m.failedTxCount}/
                  {m.totalTxCount}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    ops.onNotifyMerchants([m.id]);
                  }}
                  className="text-sky-400 hover:text-sky-300"
                >
                  {notified ? "Update Sent" : "Send SLA Update"}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * 10. gateway-health-matrix: Acquirer & Gateway Node Health
 */
function GatewayHealthMatrixWidget({ variant, ops }: WidgetRenderProps) {
  const { failoverApplied } = ops.simulation;
  return (
    <div className="grid grid-cols-1 gap-2">
      {GATEWAY_HEALTH.map((gw) => {
        const isAdyen = gw.gatewayNode === "adyen-eu-west-1";
        const isCheckout = gw.gatewayNode === "checkout-eu-central-1";
        const effectiveStatus =
          failoverApplied && isAdyen
            ? "warning"
            : gw.status;
        const effectiveTraffic =
          failoverApplied && isAdyen
            ? 5
            : failoverApplied && isCheckout
            ? 55
            : gw.activeTrafficSharePct;
        const effectiveP95 =
          failoverApplied && isAdyen ? 680 : gw.p95Ms;

        return (
          <div
            key={gw.gatewayNode}
            className="rounded-lg border border-zinc-800/90 bg-zinc-950/70 p-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Server
                  className={`h-4 w-4 ${
                    effectiveStatus === "degraded"
                      ? "text-rose-400"
                      : effectiveStatus === "warning"
                      ? "text-amber-400"
                      : "text-emerald-400"
                  }`}
                />
                <div>
                  <div className="font-mono text-xs font-semibold text-zinc-100">
                    {gw.gatewayNode}
                  </div>
                  {variant !== "compact" && (
                    <div className="text-[11px] text-zinc-400">
                      {gw.acquirer} • {gw.region}
                    </div>
                  )}
                </div>
              </div>
              <div className="text-right font-mono text-[11px]">
                <span
                  className={`rounded border px-1.5 py-0.5 ${
                    gw.circuitBreakerState === "HALF_OPEN" && !failoverApplied
                      ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                      : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  }`}
                >
                  {failoverApplied && isAdyen ? "DRAINED 5%" : gw.circuitBreakerState}
                </span>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-zinc-400">
              <span>p95: {effectiveP95}ms</span>
              <span>Err: {gw.errorRatePct}%</span>
              <span>Traffic: {effectiveTraffic}%</span>
            </div>

            {variant === "expanded" && (
              <div className="mt-2">
                <div className="mb-1 flex justify-between text-[10px] text-zinc-500">
                  <span>Capacity Utilization</span>
                  <span>{failoverApplied && isAdyen ? 28 : gw.capacityPct}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-zinc-800">
                  <div
                    className={`h-full rounded-full ${
                      gw.capacityPct > 85 && !failoverApplied
                        ? "bg-rose-500"
                        : "bg-emerald-500"
                    }`}
                    style={{
                      width: `${failoverApplied && isAdyen ? 28 : gw.capacityPct}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * 11. resolution-playbooks: Executable Step-by-Step Resolution Runbooks
 */
function ResolutionPlaybooksWidget({ variant, ops }: WidgetRenderProps) {
  const activeTx = TRANSACTIONS.find((t) => t.id === ops.selectedTransactionId);
  const focusedPlaybook =
    RESOLUTION_PLAYBOOKS.find(
      (pb) => pb.id === activeTx?.playbookId || pb.rootCauseId === ops.selectedRootCauseId
    ) ?? RESOLUTION_PLAYBOOKS[0];

  const playbooks =
    variant === "compact" ? [focusedPlaybook] : RESOLUTION_PLAYBOOKS.slice(0, 3);

  return (
    <div className="space-y-2.5">
      {playbooks.map((pb) => {
        const executed = ops.simulation.executedPlaybookIds.includes(pb.id);
        return (
          <div
            key={pb.id}
            className="rounded-lg border border-zinc-800/90 bg-zinc-950/75 p-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ${severityStyle(
                      pb.urgency === "normal" ? "low" : pb.urgency
                    )}`}
                  >
                    {pb.urgency}
                  </span>
                  <span className="font-mono text-[11px] text-emerald-400">
                    +{formatUsd(pb.estimatedRecoveryUsd)} est.
                  </span>
                </div>
                <div className="mt-1 text-xs font-semibold text-zinc-100">
                  {pb.title}
                </div>
              </div>

              <button
                type="button"
                onClick={() => ops.onExecutePlaybook(pb.id)}
                disabled={executed}
                className={`inline-flex shrink-0 items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium transition ${
                  executed
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                }`}
              >
                {executed ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Executed
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" /> Run
                  </>
                )}
              </button>
            </div>

            {variant !== "compact" && (
              <p className="mt-1.5 text-xs text-zinc-400">{pb.summary}</p>
            )}

            {variant === "expanded" && (
              <div className="mt-2.5 space-y-1.5 border-t border-zinc-800/80 pt-2">
                {pb.steps.map((step) => (
                  <div
                    key={step.stepNumber}
                    className="rounded border border-zinc-800/70 bg-zinc-900/60 px-2.5 py-1.5 text-[11px]"
                  >
                    <div className="font-medium text-zinc-200">
                      {step.stepNumber}. {step.title}
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-sky-300">
                      {step.commandOrEndpoint}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * 12. failure-code-breakdown: Error Code Breakdown Chart
 */
function FailureCodeBreakdownWidget({ variant, ops }: WidgetRenderProps) {
  const mounted = useClientMounted();
  const data = [
    { code: "GATEWAY_TIMEOUT", count: 196, color: "#f43f5e" },
    { code: "3DS_AUTH_FAILED", count: 121, color: "#f59e0b" },
    { code: "ISSUER_UNAVAILABLE", count: 64, color: "#38bdf8" },
    { code: "INSUFFICIENT_FUNDS", count: 33, color: "#71717a" },
    { code: "RISK_HOLD", count: 12, color: "#a78bfa" },
  ];

  return (
    <div className="space-y-2.5">
      {variant !== "compact" && (
        <div style={{ height: variant === "expanded" ? 190 : 145 }} className="w-full min-w-0">
          {mounted ? (
            <ResponsiveContainer
              width="100%"
              height={variant === "expanded" ? 190 : 145}
            >
              <BarChart
                data={data}
                layout="vertical"
                margin={{ top: 2, right: 12, left: 6, bottom: 2 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis type="number" stroke="#71717a" tick={{ fontSize: 10 }} />
                <YAxis
                  type="category"
                  dataKey="code"
                  width={122}
                  stroke="#a1a1aa"
                  tick={{ fontSize: 9 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#09090b",
                    borderColor: "#27272a",
                    borderRadius: "8px",
                    fontSize: "11px",
                  }}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {data.map((entry) => (
                    <Cell key={entry.code} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full animate-pulse rounded bg-zinc-900/50" />
          )}
        </div>
      )}

      <div className="space-y-1.5">
        {data.slice(0, variant === "compact" ? 3 : 5).map((item) => (
          <button
            key={item.code}
            type="button"
            onClick={() =>
              ops.onSelectFailureCode(
                ops.selectedFailureCode === item.code
                  ? "ALL"
                  : (item.code as FailureCode)
              )
            }
            className={`flex w-full items-center justify-between rounded border px-2.5 py-1.5 text-xs transition ${
              ops.selectedFailureCode === item.code
                ? "border-sky-500/60 bg-sky-500/15"
                : "border-zinc-800/80 bg-zinc-950/60 hover:border-zinc-700"
            }`}
          >
            <span className="font-mono text-[11px] text-zinc-200">{item.code}</span>
            <span className="font-mono text-xs text-zinc-400">{item.count} tx</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * 13. three-ds-challenge-monitor: 3DS2 SCA & Chargeback / Fraud Alert Monitor
 */
function ThreeDsChallengeMonitorWidget({ variant, ops }: WidgetRenderProps) {
  const riskAlerts = TRANSACTIONS.filter(
    (t) => t.threeDsStatus === "timeout" || t.failureCode === "RISK_HOLD"
  );

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-2.5">
          <div className="text-[11px] text-zinc-400">ACS Challenge Timeouts</div>
          <div className="mt-1 font-mono text-lg font-semibold text-amber-300">
            {ops.simulation.traBypassEnabled ? "2.1%" : "11.2%"}
          </div>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-2.5">
          <div className="text-[11px] text-zinc-400">Chargeback / Risk Holds</div>
          <div className="mt-1 font-mono text-lg font-semibold text-violet-300">
            0.04% <span className="text-[11px] text-zinc-400">(12 alerts)</span>
          </div>
        </div>
      </div>

      {variant !== "compact" && (
        <div className="space-y-1.5">
          {riskAlerts.slice(0, variant === "expanded" ? 5 : 3).map((tx) => (
            <div
              key={tx.id}
              className="flex items-center justify-between rounded border border-zinc-800/80 bg-zinc-950/60 px-2.5 py-1.5 text-xs"
            >
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                <span className="font-mono text-zinc-200">{tx.id}</span>
                <span className="text-zinc-400">{tx.merchantName}</span>
              </div>
              <span className="font-mono text-[11px] text-amber-300">
                {tx.failureCode}
              </span>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={ops.onToggleTraBypass}
        className={`w-full rounded-md border px-3 py-1.5 text-xs font-medium transition ${
          ops.simulation.traBypassEnabled
            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
            : "border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
        }`}
      >
        {ops.simulation.traBypassEnabled
          ? "PSD2 TRA Low-Risk Exemption Active"
          : "Activate Adaptive TRA Soft-Exemption"}
      </button>
    </div>
  );
}

/**
 * 14. smart-retry-queue: Smart-Retry & Recovery Queue
 */
function SmartRetryQueueWidget({ variant, ops }: WidgetRenderProps) {
  const retryable = TRANSACTIONS.filter((t) => t.retryEligible);
  const items = variant === "compact" ? retryable.slice(0, 2) : retryable.slice(0, 5);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-xs">
        <div>
          <div className="text-zinc-400">Queued Recoverable Volume</div>
          <div className="font-mono text-base font-semibold text-emerald-300">
            {ops.simulation.retryBatchExecuted ? "$0 (Dispatched)" : "$229,200"}
          </div>
        </div>
        <button
          type="button"
          onClick={ops.onRunRetryBatch}
          disabled={ops.simulation.retryBatchExecuted}
          className={`rounded px-2.5 py-1.5 text-xs font-medium ${
            ops.simulation.retryBatchExecuted
              ? "bg-emerald-500/20 text-emerald-300"
              : "bg-sky-500 text-zinc-950 hover:bg-sky-400"
          }`}
        >
          {ops.simulation.retryBatchExecuted ? "Replayed" : "Replay 381 Tx"}
        </button>
      </div>

      <div className="space-y-1.5">
        {items.map((tx) => (
          <div
            key={tx.id}
            className="flex items-center justify-between rounded border border-zinc-800/80 bg-zinc-950/60 px-2.5 py-1.5 text-xs"
          >
            <div>
              <span className="font-mono text-zinc-200">{tx.id}</span>
              <span className="ml-2 text-zinc-400">{tx.merchantName}</span>
            </div>
            <span className="font-mono text-emerald-300">
              {formatUsd(tx.amountUsd)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * 15. executive-impact-brief: Quick Export / Report Builder
 */
function ExecutiveImpactBriefWidget({ variant, ops }: WidgetRenderProps) {
  const [copied, setCopied] = useState(false);
  const effective = getEffectiveMetrics(ops.simulation);

  const buildReportPayload = () => ({
    generatedAt: new Date().toISOString(),
    incidentId: MOCK_OPS_DATA.incidentId,
    headline: MOCK_OPS_DATA.incidentHeadline,
    kpis: {
      grossVolume24hUsd: REVENUE_KPIS.grossVolume24hUsd,
      hourlyRunRateUsd: REVENUE_KPIS.hourlyRunRateUsd,
      effectiveAuthRatePct: effective.authRate,
      revenueAtRiskUsd: effective.revenueAtRisk,
      recoveredUsd: effective.recoveredUsd,
      p95LatencyMs: effective.p95Latency,
    },
    affectedMerchants: AFFECTED_MERCHANTS.map((m) => ({
      name: m.name,
      tier: m.tier,
      authRatePct: m.authRatePct,
      revenueAtRiskUsd: m.revenueAtRiskUsd,
    })),
  });

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(buildReportPayload(), null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `webmorph-executive-brief-${MOCK_OPS_DATA.incidentId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadCsv = () => {
    const header = "Merchant,Tier,Region,AuthRatePct,RevenueAtRiskUsd,TopFailureCode\n";
    const rows = AFFECTED_MERCHANTS.map(
      (m) =>
        `"${m.name}",${m.tier},${m.region},${m.authRatePct},${m.revenueAtRiskUsd},${m.topFailureCode ?? "NONE"}`
    ).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `webmorph-merchant-impact-${MOCK_OPS_DATA.incidentId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySummary = async () => {
    const text = `WebMorph Executive Brief (${MOCK_OPS_DATA.incidentId}): Auth Rate ${effective.authRate}% (vs ${REVENUE_KPIS.baselineAuthRatePct}% baseline). Revenue at risk: ${formatUsd(effective.revenueAtRisk)}. Recoverable via EU-West failover + TRA bypass: ${formatUsd(REVENUE_KPIS.recoverableRevenueUsd)}.`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in headless contexts
    }
  };

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-zinc-800 bg-zinc-950/75 p-3 text-xs leading-relaxed text-zinc-300">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-zinc-100">
            Board Financial Exposure Summary
          </span>
          <span className="shrink-0 whitespace-nowrap font-mono text-[11px] text-emerald-300">
            Recovery ETA: ~3 mins
          </span>
        </div>
        <p className="mt-1.5 text-zinc-400">
          {ops.simulation.failoverApplied
            ? `EU-West failover restored global auth rate to ${effective.authRate}%, shielding ${formatUsd(effective.recoveredUsd)}/hr across Strategic accounts.`
            : `EU-West acquirer saturation has reduced authorization rate by ${Math.abs(REVENUE_KPIS.authRateDeltaPct)} pts, placing ${formatUsd(effective.revenueAtRisk)}/hr at risk. Automated failover recovers ~${formatUsd(REVENUE_KPIS.recoverableRevenueUsd)} within 3 minutes.`}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleDownloadCsv}
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-100 hover:bg-zinc-800"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
          Export CSV
        </button>
        <button
          type="button"
          onClick={handleDownloadJson}
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-100 hover:bg-zinc-800"
        >
          <Download className="h-3.5 w-3.5 text-sky-400" />
          Export JSON Brief
        </button>
        {variant !== "compact" && (
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-100 hover:bg-zinc-800"
          >
            <Copy className="h-3.5 w-3.5 text-amber-400" />
            {copied ? "Copied!" : "Copy Summary"}
          </button>
        )}
      </div>

      {variant === "expanded" && (
        <div className="grid grid-cols-3 gap-2 rounded-lg border border-zinc-800/80 bg-zinc-950/60 p-2.5 font-mono text-xs">
          <div>
            <div className="text-[10px] text-zinc-500">Strategic Risk</div>
            <div className="text-rose-300">$139.8k</div>
          </div>
          <div>
            <div className="text-[10px] text-zinc-500">Enterprise Risk</div>
            <div className="text-amber-300">$109.7k</div>
          </div>
          <div>
            <div className="text-[10px] text-zinc-500">Net Protected</div>
            <div className="text-emerald-300">{formatUsd(effective.recoveredUsd)}</div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * 16. regional-corridor-heatmap: Regional Payment Corridor Breakdown
 */
function RegionalCorridorHeatmapWidget({ variant, ops }: WidgetRenderProps) {
  const corridors = [
    {
      region: "EU-West",
      authRate: ops.simulation.failoverApplied ? 96.4 : 75.8,
      latency: ops.simulation.failoverApplied ? 340 : 5420,
      share: "38%",
    },
    {
      region: "EU-Central",
      authRate: ops.simulation.traBypassEnabled ? 96.9 : 88.4,
      latency: 315,
      share: "22%",
    },
    {
      region: "UK",
      authRate: 91.2,
      latency: 1980,
      share: "16%",
    },
    {
      region: "US-East",
      authRate: 97.1,
      latency: 245,
      share: "24%",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-2">
      {corridors.map((c) => {
        const tone =
          c.authRate >= 95
            ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
            : c.authRate >= 85
            ? "border-amber-500/35 bg-amber-500/10 text-amber-300"
            : "border-rose-500/40 bg-rose-500/15 text-rose-300";

        return (
          <div key={c.region} className={`rounded-lg border p-2.5 ${tone}`}>
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-1">
                <Globe2 className="h-3.5 w-3.5" />
                {c.region}
              </span>
              <span className="font-mono text-[11px]">{c.share}</span>
            </div>
            <div className="mt-1.5 font-mono text-base font-bold tabular-nums">
              {c.authRate}%
            </div>
            {variant !== "compact" && (
              <div className="mt-0.5 font-mono text-[10px] opacity-80">
                p95 {c.latency}ms
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * 17. guided-remediation-wizard: High-contrast Accessibility & Simplified Focus Mode
 */
function GuidedRemediationWizardWidget({
  activeStageIndex = 0,
  onAdvanceWizardStep,
  ops,
}: WidgetRenderProps) {
  const effective = getEffectiveMetrics(ops.simulation);
  const steps = [
    {
      title: "Step 1 of 3: Understand What Happened",
      body: "Our European payment gateway (Adyen EU-West) is overloaded right now. Normal checkouts are timing out after 5 seconds, affecting NordicAir and Veloce.",
      highlight: `Current Impact: ${effective.failedTx} failed checkouts (${formatUsd(
        effective.revenueAtRisk
      )} at risk).`,
      ctaLabel: "Continue to Safe Fix",
      onAction: onAdvanceWizardStep,
    },
    {
      title: "Step 2 of 3: Switch Traffic to Backup Gateway",
      body: "Checkout.com EU-Central is completely healthy (44% load, 315ms response time). Switching traffic moves payments onto the healthy line safely.",
      highlight: ops.simulation.failoverApplied
        ? "Traffic switch is complete! You can move to verification."
        : "Click below to move EU-West payments to Checkout.com EU-Central.",
      ctaLabel: ops.simulation.failoverApplied
        ? "Proceed to Step 3"
        : "Switch to Healthy Gateway",
      onAction: () => {
        if (!ops.simulation.failoverApplied) {
          ops.onTriggerFailover();
        }
        onAdvanceWizardStep?.();
      },
    },
    {
      title: "Step 3 of 3: Confirm Customer Payments Recovered",
      body: "Verify that the authorization success rate is climbing back above 95% and notify the two affected merchants that checkout service is healthy.",
      highlight: `Current Success Rate: ${effective.authRate}% (Target: 96.5%).`,
      ctaLabel:
        ops.simulation.notifiedMerchantIds.length >= 2
          ? "All Merchants Notified"
          : "Notify Affected Merchants",
      onAction: () =>
        ops.onNotifyMerchants(["mrc_nordic_air", "mrc_veloce_retail"]),
    },
  ];

  const current = steps[Math.min(activeStageIndex, steps.length - 1)];

  return (
    <div className="space-y-4 rounded-xl border border-emerald-500/35 bg-zinc-950/90 p-5">
      <div className="flex items-center gap-2 text-sm font-medium text-emerald-300">
        <Sparkles className="h-5 w-5" />
        <span>Single-Focus Guided Mode • Step {activeStageIndex + 1} of 3</span>
      </div>

      <h3 className="text-xl font-semibold tracking-tight text-white">
        {current.title}
      </h3>

      <p className="max-w-3xl text-base leading-relaxed text-zinc-200">
        {current.body}
      </p>

      <div className="rounded-lg border border-zinc-700 bg-zinc-900/90 p-4 text-base font-medium text-amber-200">
        {current.highlight}
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          onClick={current.onAction}
          className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 text-base font-semibold text-zinc-950 transition hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-300"
        >
          {current.ctaLabel}
          <ArrowRight className="h-5 w-5" />
        </button>

        {!ops.simulation.retryBatchExecuted && activeStageIndex >= 1 && (
          <button
            type="button"
            onClick={ops.onRunRetryBatch}
            className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-zinc-600 bg-zinc-900 px-5 py-3 text-base font-medium text-zinc-100 hover:bg-zinc-800"
          >
            <RefreshCw className="h-5 w-5" />
            Replay Stalled Payments
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Exhaustive compile-time-verified registry mapping every KnownWidgetId in WIDGET_CATALOG
 * to a real interactive component with zero missing-ID fallbacks.
 */
export const WIDGET_REGISTRY: Record<
  KnownWidgetId,
  React.ComponentType<WidgetRenderProps>
> = {
  "revenue-kpi-strip": RevenueKpiStripWidget,
  "critical-incident-banner": CriticalIncidentBannerWidget,
  "one-click-failover-controls": OneClickFailoverControlsWidget,
  "failed-transactions-table": FailedTransactionsTableWidget,
  "root-cause-diagnostics": RootCauseDiagnosticsWidget,
  "latency-telemetry-chart": LatencyTelemetryChartWidget,
  "auth-rate-trend-chart": AuthRateTrendChartWidget,
  "correlated-log-stream": CorrelatedLogStreamWidget,
  "affected-merchants-panel": AffectedMerchantsPanelWidget,
  "gateway-health-matrix": GatewayHealthMatrixWidget,
  "resolution-playbooks": ResolutionPlaybooksWidget,
  "failure-code-breakdown": FailureCodeBreakdownWidget,
  "three-ds-challenge-monitor": ThreeDsChallengeMonitorWidget,
  "smart-retry-queue": SmartRetryQueueWidget,
  "executive-impact-brief": ExecutiveImpactBriefWidget,
  "regional-corridor-heatmap": RegionalCorridorHeatmapWidget,
  "guided-remediation-wizard": GuidedRemediationWizardWidget,
};

export function isRegisteredWidgetId(id: string): id is KnownWidgetId {
  return id in WIDGET_REGISTRY;
}

export function getWidgetIcon(widgetId: KnownWidgetId) {
  const icons: Record<KnownWidgetId, React.ComponentType<{ className?: string }>> = {
    "revenue-kpi-strip": TrendingUp,
    "critical-incident-banner": AlertTriangle,
    "one-click-failover-controls": Zap,
    "failed-transactions-table": Layers,
    "root-cause-diagnostics": Terminal,
    "latency-telemetry-chart": Activity,
    "auth-rate-trend-chart": TrendingUp,
    "correlated-log-stream": Clock,
    "affected-merchants-panel": ExternalLink,
    "gateway-health-matrix": Server,
    "resolution-playbooks": Play,
    "failure-code-breakdown": ShieldAlert,
    "three-ds-challenge-monitor": ShieldCheck,
    "smart-retry-queue": RefreshCw,
    "executive-impact-brief": Download,
    "regional-corridor-heatmap": Globe2,
    "guided-remediation-wizard": Sparkles,
  };
  return icons[widgetId];
}

export function WidgetRegistry({
  widgetId,
  ...rest
}: { widgetId: KnownWidgetId } & Omit<WidgetRenderProps, "widgetId">) {
  const Component = WIDGET_REGISTRY[widgetId];
  return <Component widgetId={widgetId} {...rest} />;
}

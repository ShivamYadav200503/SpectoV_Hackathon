export type FailureCode =
  | "GATEWAY_TIMEOUT"
  | "3DS_AUTH_FAILED"
  | "INSUFFICIENT_FUNDS"
  | "ISSUER_UNAVAILABLE"
  | "RISK_HOLD";

export type TransactionStatus = "FAILED" | "SUCCEEDED" | "PENDING_RETRY";

export type FailureCategory =
  | "infrastructure"
  | "authentication"
  | "issuer"
  | "customer"
  | "risk";

export type SeverityLevel = "critical" | "high" | "medium" | "low";

export type GatewayNodeId =
  | "adyen-eu-west-1"
  | "checkout-eu-central-1"
  | "stripe-us-east-1"
  | "worldpay-uk-1";

export interface PaymentTransaction {
  id: string;
  traceId: string;
  merchantId: string;
  merchantName: string;
  amountUsd: number;
  currency: "USD" | "EUR" | "GBP" | "SEK";
  localAmount: number;
  status: TransactionStatus;
  failureCode: FailureCode | null;
  failureCategory: FailureCategory | null;
  failureMessage: string | null;
  gatewayNode: GatewayNodeId;
  acquirer: string;
  cardBrand: "Visa" | "Mastercard" | "Amex" | "SEPA";
  cardLast4: string;
  region: "EU-West" | "EU-Central" | "US-East" | "UK";
  customerCountry: string;
  latencyMs: number;
  httpStatus: number;
  threeDsStatus: "timeout" | "challenged" | "frictionless" | "not_required";
  retryEligible: boolean;
  retryCount: number;
  rootCauseId: string | null;
  playbookId: string | null;
  timestamp: string;
}

export interface RootCauseTelemetry {
  id: string;
  title: string;
  summary: string;
  severity: SeverityLevel;
  confidence: number;
  primaryFailureCode: FailureCode;
  gatewayNode: GatewayNodeId;
  subsystem: string;
  detectedAt: string;
  errorRatePct: number;
  baselineErrorRatePct: number;
  p95LatencyMs: number;
  affectedTransactionIds: string[];
  affectedMerchantIds: string[];
  correlatedEventIds: string[];
  recommendedPlaybookId: string;
  telemetrySignals: Array<{
    metric: string;
    observed: string;
    baseline: string;
    delta: string;
  }>;
}

export interface SystemEventLog {
  id: string;
  timestamp: string;
  level: "CRITICAL" | "ERROR" | "WARN" | "INFO";
  service: string;
  gatewayNode: GatewayNodeId;
  traceId: string;
  transactionId: string | null;
  merchantId: string | null;
  rootCauseId: string | null;
  eventCode: string;
  httpStatus: number | null;
  durationMs: number;
  message: string;
  metadata: Record<string, string | number | boolean>;
}

export interface AffectedMerchant {
  id: string;
  name: string;
  tier: "Strategic" | "Enterprise" | "Growth";
  industry: string;
  region: "EU-West" | "EU-Central" | "US-East" | "UK";
  primaryGateway: GatewayNodeId;
  healthStatus: "critical" | "degraded" | "healthy";
  hourlyGmvUsd: number;
  revenueAtRiskUsd: number;
  authRatePct: number;
  baselineAuthRatePct: number;
  slaThresholdPct: number;
  failedTxCount: number;
  totalTxCount: number;
  topFailureCode: FailureCode | null;
  accountOwner: string;
  incidentTicketId: string | null;
  affectedRootCauseIds: string[];
}

export interface LatencyMetricPoint {
  timeLabel: string;
  timestamp: string;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  authRatePct: number;
  txPerMin: number;
  gatewayTimeouts: number;
  threeDsFailures: number;
  insufficientFunds: number;
  issuerUnavailable: number;
  succeededCount: number;
}

export interface GatewayNodeHealth {
  gatewayNode: GatewayNodeId;
  acquirer: string;
  region: string;
  status: "degraded" | "warning" | "healthy";
  p50Ms: number;
  p95Ms: number;
  errorRatePct: number;
  capacityPct: number;
  circuitBreakerState: "HALF_OPEN" | "CLOSED" | "OPEN";
  activeTrafficSharePct: number;
}

export interface RevenueKpis {
  snapshotTime: string;
  grossVolume24hUsd: number;
  hourlyRunRateUsd: number;
  revenueAtRiskUsd: number;
  recoverableRevenueUsd: number;
  estimatedLossPerMinUsd: number;
  globalAuthRatePct: number;
  baselineAuthRatePct: number;
  authRateDeltaPct: number;
  activeIncidentsCount: number;
  criticalMerchantsCount: number;
  failedTxLastHour: number;
  retryableTxCount: number;
  avgGatewayLatencyMs: number;
  p95LatencyMs: number;
}

export interface PlaybookStep {
  stepNumber: number;
  title: string;
  action: string;
  commandOrEndpoint: string;
  expectedOutcome: string;
  estimatedSeconds: number;
  status: "ready" | "recommended" | "optional";
}

export interface ResolutionPlaybook {
  id: string;
  title: string;
  summary: string;
  urgency: "critical" | "high" | "normal";
  automated: boolean;
  ownerTeam: string;
  targetFailureCodes: FailureCode[];
  rootCauseId: string;
  estimatedRecoveryUsd: number;
  estimatedRecoveryMinutes: number;
  preconditions: string[];
  steps: PlaybookStep[];
  rollbackPlan: string;
}

export interface FintechOpsDataset {
  environment: string;
  incidentId: string;
  incidentHeadline: string;
  revenueKpis: RevenueKpis;
  affectedMerchants: AffectedMerchant[];
  rootCauses: RootCauseTelemetry[];
  transactions: PaymentTransaction[];
  systemLogs: SystemEventLog[];
  latencyMetrics: LatencyMetricPoint[];
  gatewayHealth: GatewayNodeHealth[];
  resolutionPlaybooks: ResolutionPlaybook[];
}

export const AFFECTED_MERCHANTS: AffectedMerchant[] = [
  {
    id: "mrc_nordic_air",
    name: "NordicAir Bookings",
    tier: "Strategic",
    industry: "Aviation & Ticketing",
    region: "EU-West",
    primaryGateway: "adyen-eu-west-1",
    healthStatus: "critical",
    hourlyGmvUsd: 482000,
    revenueAtRiskUsd: 118400,
    authRatePct: 74.2,
    baselineAuthRatePct: 97.6,
    slaThresholdPct: 96.5,
    failedTxCount: 164,
    totalTxCount: 636,
    topFailureCode: "GATEWAY_TIMEOUT",
    accountOwner: "Elena Lindqvist",
    incidentTicketId: "INC-4821",
    affectedRootCauseIds: ["rc_gw_timeout_eu_west", "rc_3ds_acs_stall"],
  },
  {
    id: "mrc_veloce_retail",
    name: "Veloce Commerce EU",
    tier: "Enterprise",
    industry: "Omnichannel Retail",
    region: "EU-West",
    primaryGateway: "adyen-eu-west-1",
    healthStatus: "critical",
    hourlyGmvUsd: 315000,
    revenueAtRiskUsd: 79250,
    authRatePct: 77.8,
    baselineAuthRatePct: 96.9,
    slaThresholdPct: 95.5,
    failedTxCount: 142,
    totalTxCount: 640,
    topFailureCode: "GATEWAY_TIMEOUT",
    accountOwner: "Marcus Vance",
    incidentTicketId: "INC-4821",
    affectedRootCauseIds: ["rc_gw_timeout_eu_west", "rc_3ds_acs_stall"],
  },
  {
    id: "mrc_lumina_saas",
    name: "Lumina Cloud Billing",
    tier: "Enterprise",
    industry: "B2B SaaS Subscriptions",
    region: "EU-Central",
    primaryGateway: "checkout-eu-central-1",
    healthStatus: "degraded",
    hourlyGmvUsd: 210000,
    revenueAtRiskUsd: 28600,
    authRatePct: 88.4,
    baselineAuthRatePct: 97.9,
    slaThresholdPct: 96.0,
    failedTxCount: 53,
    totalTxCount: 457,
    topFailureCode: "3DS_AUTH_FAILED",
    accountOwner: "Priya Nair",
    incidentTicketId: "INC-4824",
    affectedRootCauseIds: ["rc_3ds_acs_stall", "rc_issuer_throttle"],
  },
  {
    id: "mrc_meridian_travel",
    name: "Meridian Rail & Stays",
    tier: "Strategic",
    industry: "Hospitality",
    region: "UK",
    primaryGateway: "worldpay-uk-1",
    healthStatus: "degraded",
    hourlyGmvUsd: 265000,
    revenueAtRiskUsd: 21400,
    authRatePct: 91.2,
    baselineAuthRatePct: 97.1,
    slaThresholdPct: 95.5,
    failedTxCount: 41,
    totalTxCount: 466,
    topFailureCode: "ISSUER_UNAVAILABLE",
    accountOwner: "Arthur Pendelton",
    incidentTicketId: "INC-4826",
    affectedRootCauseIds: ["rc_issuer_throttle", "rc_gw_timeout_eu_west"],
  },
  {
    id: "mrc_kinetix_gaming",
    name: "Kinetix Digital Store",
    tier: "Growth",
    industry: "Digital Goods",
    region: "US-East",
    primaryGateway: "stripe-us-east-1",
    healthStatus: "healthy",
    hourlyGmvUsd: 148000,
    revenueAtRiskUsd: 4950,
    authRatePct: 95.8,
    baselineAuthRatePct: 96.4,
    slaThresholdPct: 94.0,
    failedTxCount: 19,
    totalTxCount: 452,
    topFailureCode: "INSUFFICIENT_FUNDS",
    accountOwner: "Devon Brooks",
    incidentTicketId: null,
    affectedRootCauseIds: ["rc_customer_balance"],
  },
  {
    id: "mrc_aurora_health",
    name: "Aurora Telehealth Pay",
    tier: "Enterprise",
    industry: "Healthcare Payments",
    region: "US-East",
    primaryGateway: "stripe-us-east-1",
    healthStatus: "healthy",
    hourlyGmvUsd: 195000,
    revenueAtRiskUsd: 1850,
    authRatePct: 98.1,
    baselineAuthRatePct: 98.3,
    slaThresholdPct: 97.0,
    failedTxCount: 7,
    totalTxCount: 368,
    topFailureCode: "INSUFFICIENT_FUNDS",
    accountOwner: "Clara Chen",
    incidentTicketId: null,
    affectedRootCauseIds: ["rc_customer_balance"],
  },
];

export const ROOT_CAUSES: RootCauseTelemetry[] = [
  {
    id: "rc_gw_timeout_eu_west",
    title: "EU-West Acquirer TLS Pool Saturation",
    summary:
      "Edge proxy fra-edge-04 exhausted outbound TLS keep-alive sockets to adyen-eu-west-1, driving p95 auth latency from 310ms to 5,420ms and causing upstream 504 GATEWAY_TIMEOUT spikes.",
    severity: "critical",
    confidence: 0.94,
    primaryFailureCode: "GATEWAY_TIMEOUT",
    gatewayNode: "adyen-eu-west-1",
    subsystem: "egress-tls-mux / fra-edge-04",
    detectedAt: "2026-12-05T17:24:10Z",
    errorRatePct: 24.6,
    baselineErrorRatePct: 0.7,
    p95LatencyMs: 5420,
    affectedTransactionIds: ["tx_90481a", "tx_90482c", "tx_90485f", "tx_90488k", "tx_90491p"],
    affectedMerchantIds: ["mrc_nordic_air", "mrc_veloce_retail", "mrc_meridian_travel"],
    correlatedEventIds: ["evt_7101", "evt_7102", "evt_7104", "evt_7107", "evt_7110", "evt_7114"],
    recommendedPlaybookId: "pb_failover_eu_west",
    telemetrySignals: [
      { metric: "TLS Socket Pool Utilization", observed: "99.4%", baseline: "41.0%", delta: "+58.4%" },
      { metric: "p95 Acquirer Roundtrip", observed: "5,420 ms", baseline: "310 ms", delta: "+1,648%" },
      { metric: "Upstream 504 Rate", observed: "24.6%", baseline: "0.7%", delta: "+23.9 pts" },
    ],
  },
  {
    id: "rc_3ds_acs_stall",
    title: "PSD2 3DS2 Issuer ACS Challenge Stalls",
    summary:
      "EuroBank & Nordea ACS challenge endpoints intermittently drop Creq callbacks after 3,800ms, leaving high-value SCA checkouts stuck in 3DS_AUTH_FAILED state.",
    severity: "high",
    confidence: 0.89,
    primaryFailureCode: "3DS_AUTH_FAILED",
    gatewayNode: "checkout-eu-central-1",
    subsystem: "3ds2-orchestrator / acs-webhook-router",
    detectedAt: "2026-12-05T17:29:45Z",
    errorRatePct: 11.2,
    baselineErrorRatePct: 1.4,
    p95LatencyMs: 3940,
    affectedTransactionIds: ["tx_90483d", "tx_90486g", "tx_90490n", "tx_90493r"],
    affectedMerchantIds: ["mrc_nordic_air", "mrc_veloce_retail", "mrc_lumina_saas"],
    correlatedEventIds: ["evt_7103", "evt_7106", "evt_7109", "evt_7113"],
    recommendedPlaybookId: "pb_3ds_soft_exemptions",
    telemetrySignals: [
      { metric: "ACS CRes Callback Timeout", observed: "11.2%", baseline: "1.4%", delta: "+9.8 pts" },
      { metric: "SCA Challenge Drop-off", observed: "18.5%", baseline: "4.2%", delta: "+14.3 pts" },
      { metric: "TRA Exemption Eligibility", observed: "68.0%", baseline: "64.0%", delta: "+4.0 pts" },
    ],
  },
  {
    id: "rc_issuer_throttle",
    title: "UK/EU Card Scheme Issuer Switch Throttling",
    summary:
      "Secondary issuer settlement switch returning HTTP 503 ISSUER_UNAVAILABLE bursts during 17:30 UTC clearing cutover, primarily hitting retryable recurring charges.",
    severity: "medium",
    confidence: 0.81,
    primaryFailureCode: "ISSUER_UNAVAILABLE",
    gatewayNode: "worldpay-uk-1",
    subsystem: "iso8583-bridge / uk-clear-02",
    detectedAt: "2026-12-05T17:33:20Z",
    errorRatePct: 6.4,
    baselineErrorRatePct: 0.9,
    p95LatencyMs: 1980,
    affectedTransactionIds: ["tx_90487h", "tx_90492q"],
    affectedMerchantIds: ["mrc_lumina_saas", "mrc_meridian_travel"],
    correlatedEventIds: ["evt_7108", "evt_7112"],
    recommendedPlaybookId: "pb_smart_retry_queue",
    telemetrySignals: [
      { metric: "ISO-8583 RC91 Responses", observed: "6.4%", baseline: "0.9%", delta: "+5.5 pts" },
      { metric: "Smart-Retry Recovery Yield", observed: "79.2%", baseline: "81.0%", delta: "-1.8 pts" },
    ],
  },
  {
    id: "rc_customer_balance",
    title: "Organic Cardholder Declines & Velocity Holds",
    summary:
      "Expected baseline INSUFFICIENT_FUNDS and fraud RISK_HOLD declines occurring within normal statistical bounds across non-degraded US-East corridors.",
    severity: "low",
    confidence: 0.97,
    primaryFailureCode: "INSUFFICIENT_FUNDS",
    gatewayNode: "stripe-us-east-1",
    subsystem: "issuer-response-classifier",
    detectedAt: "2026-12-05T17:15:00Z",
    errorRatePct: 2.1,
    baselineErrorRatePct: 2.0,
    p95LatencyMs: 245,
    affectedTransactionIds: ["tx_90484e", "tx_90489m", "tx_90494s"],
    affectedMerchantIds: ["mrc_kinetix_gaming", "mrc_aurora_health"],
    correlatedEventIds: ["evt_7105", "evt_7111", "evt_7115"],
    recommendedPlaybookId: "pb_dunning_notification",
    telemetrySignals: [
      { metric: "Hard Decline Ratio", observed: "2.1%", baseline: "2.0%", delta: "+0.1 pts" },
      { metric: "US-East Corridor Latency", observed: "245 ms", baseline: "238 ms", delta: "+7 ms" },
    ],
  },
];

export const TRANSACTIONS: PaymentTransaction[] = [
  {
    id: "tx_90481a",
    traceId: "tr_88f1c201",
    merchantId: "mrc_nordic_air",
    merchantName: "NordicAir Bookings",
    amountUsd: 1480.5,
    currency: "EUR",
    localAmount: 1368.0,
    status: "FAILED",
    failureCode: "GATEWAY_TIMEOUT",
    failureCategory: "infrastructure",
    failureMessage: "Upstream acquirer TLS handshake timed out after 5000ms on fra-edge-04",
    gatewayNode: "adyen-eu-west-1",
    acquirer: "Adyen EU",
    cardBrand: "Visa",
    cardLast4: "4419",
    region: "EU-West",
    customerCountry: "SE",
    latencyMs: 5018,
    httpStatus: 504,
    threeDsStatus: "frictionless",
    retryEligible: true,
    retryCount: 0,
    rootCauseId: "rc_gw_timeout_eu_west",
    playbookId: "pb_failover_eu_west",
    timestamp: "2026-12-05T17:44:52Z",
  },
  {
    id: "tx_90482c",
    traceId: "tr_88f1c204",
    merchantId: "mrc_veloce_retail",
    merchantName: "Veloce Commerce EU",
    amountUsd: 642.0,
    currency: "EUR",
    localAmount: 593.2,
    status: "FAILED",
    failureCode: "GATEWAY_TIMEOUT",
    failureCategory: "infrastructure",
    failureMessage: "Connection pool exhausted waiting for adyen-eu-west-1 upstream slot",
    gatewayNode: "adyen-eu-west-1",
    acquirer: "Adyen EU",
    cardBrand: "Mastercard",
    cardLast4: "8821",
    region: "EU-West",
    customerCountry: "DE",
    latencyMs: 5240,
    httpStatus: 504,
    threeDsStatus: "frictionless",
    retryEligible: true,
    retryCount: 1,
    rootCauseId: "rc_gw_timeout_eu_west",
    playbookId: "pb_failover_eu_west",
    timestamp: "2026-12-05T17:44:19Z",
  },
  {
    id: "tx_90483d",
    traceId: "tr_88f1c209",
    merchantId: "mrc_lumina_saas",
    merchantName: "Lumina Cloud Billing",
    amountUsd: 2400.0,
    currency: "EUR",
    localAmount: 2218.5,
    status: "FAILED",
    failureCode: "3DS_AUTH_FAILED",
    failureCategory: "authentication",
    failureMessage: "Issuer ACS CRes challenge response timed out at acs.eurobank-auth.eu",
    gatewayNode: "checkout-eu-central-1",
    acquirer: "Checkout.com EU",
    cardBrand: "Visa",
    cardLast4: "1093",
    region: "EU-Central",
    customerCountry: "FR",
    latencyMs: 3985,
    httpStatus: 402,
    threeDsStatus: "timeout",
    retryEligible: true,
    retryCount: 0,
    rootCauseId: "rc_3ds_acs_stall",
    playbookId: "pb_3ds_soft_exemptions",
    timestamp: "2026-12-05T17:43:48Z",
  },
  {
    id: "tx_90484e",
    traceId: "tr_88f1c212",
    merchantId: "mrc_kinetix_gaming",
    merchantName: "Kinetix Digital Store",
    amountUsd: 79.99,
    currency: "USD",
    localAmount: 79.99,
    status: "FAILED",
    failureCode: "INSUFFICIENT_FUNDS",
    failureCategory: "customer",
    failureMessage: "Issuer returned RC51: insufficient available balance on debit instrument",
    gatewayNode: "stripe-us-east-1",
    acquirer: "Stripe US",
    cardBrand: "Visa",
    cardLast4: "7730",
    region: "US-East",
    customerCountry: "US",
    latencyMs: 214,
    httpStatus: 402,
    threeDsStatus: "not_required",
    retryEligible: false,
    retryCount: 0,
    rootCauseId: "rc_customer_balance",
    playbookId: "pb_dunning_notification",
    timestamp: "2026-12-05T17:43:11Z",
  },
  {
    id: "tx_90485f",
    traceId: "tr_88f1c218",
    merchantId: "mrc_nordic_air",
    merchantName: "NordicAir Bookings",
    amountUsd: 2190.0,
    currency: "SEK",
    localAmount: 23140.0,
    status: "FAILED",
    failureCode: "GATEWAY_TIMEOUT",
    failureCategory: "infrastructure",
    failureMessage: "Circuit breaker half-open probe exceeded 5000ms SLA ceiling",
    gatewayNode: "adyen-eu-west-1",
    acquirer: "Adyen EU",
    cardBrand: "Mastercard",
    cardLast4: "5502",
    region: "EU-West",
    customerCountry: "NO",
    latencyMs: 5610,
    httpStatus: 504,
    threeDsStatus: "challenged",
    retryEligible: true,
    retryCount: 0,
    rootCauseId: "rc_gw_timeout_eu_west",
    playbookId: "pb_failover_eu_west",
    timestamp: "2026-12-05T17:42:37Z",
  },
  {
    id: "tx_90486g",
    traceId: "tr_88f1c225",
    merchantId: "mrc_veloce_retail",
    merchantName: "Veloce Commerce EU",
    amountUsd: 489.5,
    currency: "EUR",
    localAmount: 452.3,
    status: "FAILED",
    failureCode: "3DS_AUTH_FAILED",
    failureCategory: "authentication",
    failureMessage: "3DS2 directory server reported stale session nonce during ACS redirect",
    gatewayNode: "adyen-eu-west-1",
    acquirer: "Adyen EU",
    cardBrand: "Visa",
    cardLast4: "3214",
    region: "EU-West",
    customerCountry: "NL",
    latencyMs: 3820,
    httpStatus: 402,
    threeDsStatus: "timeout",
    retryEligible: true,
    retryCount: 1,
    rootCauseId: "rc_3ds_acs_stall",
    playbookId: "pb_3ds_soft_exemptions",
    timestamp: "2026-12-05T17:41:55Z",
  },
  {
    id: "tx_90487h",
    traceId: "tr_88f1c230",
    merchantId: "mrc_meridian_travel",
    merchantName: "Meridian Rail & Stays",
    amountUsd: 910.0,
    currency: "GBP",
    localAmount: 716.8,
    status: "PENDING_RETRY",
    failureCode: "ISSUER_UNAVAILABLE",
    failureCategory: "issuer",
    failureMessage: "Card scheme switch returned ISO-8583 RC91 (issuer temporarily inoperative)",
    gatewayNode: "worldpay-uk-1",
    acquirer: "Worldpay UK",
    cardBrand: "Mastercard",
    cardLast4: "6190",
    region: "UK",
    customerCountry: "GB",
    latencyMs: 1940,
    httpStatus: 503,
    threeDsStatus: "frictionless",
    retryEligible: true,
    retryCount: 1,
    rootCauseId: "rc_issuer_throttle",
    playbookId: "pb_smart_retry_queue",
    timestamp: "2026-12-05T17:41:04Z",
  },
  {
    id: "tx_90488k",
    traceId: "tr_88f1c236",
    merchantId: "mrc_meridian_travel",
    merchantName: "Meridian Rail & Stays",
    amountUsd: 1320.0,
    currency: "EUR",
    localAmount: 1219.8,
    status: "FAILED",
    failureCode: "GATEWAY_TIMEOUT",
    failureCategory: "infrastructure",
    failureMessage: "Cross-region fallback route to adyen-eu-west-1 stalled on TLS handshake",
    gatewayNode: "adyen-eu-west-1",
    acquirer: "Adyen EU",
    cardBrand: "Amex",
    cardLast4: "0048",
    region: "EU-West",
    customerCountry: "IE",
    latencyMs: 5390,
    httpStatus: 504,
    threeDsStatus: "frictionless",
    retryEligible: true,
    retryCount: 0,
    rootCauseId: "rc_gw_timeout_eu_west",
    playbookId: "pb_failover_eu_west",
    timestamp: "2026-12-05T17:40:28Z",
  },
  {
    id: "tx_90489m",
    traceId: "tr_88f1c241",
    merchantId: "mrc_kinetix_gaming",
    merchantName: "Kinetix Digital Store",
    amountUsd: 349.0,
    currency: "USD",
    localAmount: 349.0,
    status: "FAILED",
    failureCode: "RISK_HOLD",
    failureCategory: "risk",
    failureMessage: "Velocity rule velocity_high_risk_bin_15m triggered manual step-up hold",
    gatewayNode: "stripe-us-east-1",
    acquirer: "Stripe US",
    cardBrand: "Visa",
    cardLast4: "9812",
    region: "US-East",
    customerCountry: "CA",
    latencyMs: 268,
    httpStatus: 403,
    threeDsStatus: "not_required",
    retryEligible: false,
    retryCount: 0,
    rootCauseId: "rc_customer_balance",
    playbookId: "pb_dunning_notification",
    timestamp: "2026-12-05T17:39:42Z",
  },
  {
    id: "tx_90490n",
    traceId: "tr_88f1c247",
    merchantId: "mrc_nordic_air",
    merchantName: "NordicAir Bookings",
    amountUsd: 1840.0,
    currency: "EUR",
    localAmount: 1700.4,
    status: "FAILED",
    failureCode: "3DS_AUTH_FAILED",
    failureCategory: "authentication",
    failureMessage: "ACS browser fingerprint verification timed out before challenge screen",
    gatewayNode: "adyen-eu-west-1",
    acquirer: "Adyen EU",
    cardBrand: "Mastercard",
    cardLast4: "2745",
    region: "EU-West",
    customerCountry: "DK",
    latencyMs: 4120,
    httpStatus: 402,
    threeDsStatus: "timeout",
    retryEligible: true,
    retryCount: 0,
    rootCauseId: "rc_3ds_acs_stall",
    playbookId: "pb_3ds_soft_exemptions",
    timestamp: "2026-12-05T17:38:59Z",
  },
  {
    id: "tx_90491p",
    traceId: "tr_88f1c252",
    merchantId: "mrc_veloce_retail",
    merchantName: "Veloce Commerce EU",
    amountUsd: 1125.75,
    currency: "EUR",
    localAmount: 1040.2,
    status: "FAILED",
    failureCode: "GATEWAY_TIMEOUT",
    failureCategory: "infrastructure",
    failureMessage: "Read timeout waiting for acquirer authorization commit on fra-edge-04",
    gatewayNode: "adyen-eu-west-1",
    acquirer: "Adyen EU",
    cardBrand: "Visa",
    cardLast4: "6631",
    region: "EU-West",
    customerCountry: "BE",
    latencyMs: 5495,
    httpStatus: 504,
    threeDsStatus: "frictionless",
    retryEligible: true,
    retryCount: 0,
    rootCauseId: "rc_gw_timeout_eu_west",
    playbookId: "pb_failover_eu_west",
    timestamp: "2026-12-05T17:37:50Z",
  },
  {
    id: "tx_90492q",
    traceId: "tr_88f1c259",
    merchantId: "mrc_lumina_saas",
    merchantName: "Lumina Cloud Billing",
    amountUsd: 4800.0,
    currency: "GBP",
    localAmount: 3781.0,
    status: "PENDING_RETRY",
    failureCode: "ISSUER_UNAVAILABLE",
    failureCategory: "issuer",
    failureMessage: "Scheduled B2B renewal queued for smart retry after issuer RC91 throttle",
    gatewayNode: "worldpay-uk-1",
    acquirer: "Worldpay UK",
    cardBrand: "Visa",
    cardLast4: "4009",
    region: "UK",
    customerCountry: "GB",
    latencyMs: 1875,
    httpStatus: 503,
    threeDsStatus: "not_required",
    retryEligible: true,
    retryCount: 1,
    rootCauseId: "rc_issuer_throttle",
    playbookId: "pb_smart_retry_queue",
    timestamp: "2026-12-05T17:36:40Z",
  },
  {
    id: "tx_90493r",
    traceId: "tr_88f1c264",
    merchantId: "mrc_lumina_saas",
    merchantName: "Lumina Cloud Billing",
    amountUsd: 1560.0,
    currency: "EUR",
    localAmount: 1441.7,
    status: "FAILED",
    failureCode: "3DS_AUTH_FAILED",
    failureCategory: "authentication",
    failureMessage: "Cardholder challenge frame aborted due to upstream ACS 504 gateway error",
    gatewayNode: "checkout-eu-central-1",
    acquirer: "Checkout.com EU",
    cardBrand: "Mastercard",
    cardLast4: "7182",
    region: "EU-Central",
    customerCountry: "AT",
    latencyMs: 3910,
    httpStatus: 402,
    threeDsStatus: "timeout",
    retryEligible: true,
    retryCount: 0,
    rootCauseId: "rc_3ds_acs_stall",
    playbookId: "pb_3ds_soft_exemptions",
    timestamp: "2026-12-05T17:35:12Z",
  },
  {
    id: "tx_90494s",
    traceId: "tr_88f1c271",
    merchantId: "mrc_aurora_health",
    merchantName: "Aurora Telehealth Pay",
    amountUsd: 185.0,
    currency: "USD",
    localAmount: 185.0,
    status: "FAILED",
    failureCode: "INSUFFICIENT_FUNDS",
    failureCategory: "customer",
    failureMessage: "HSA card declined due to insufficient balance; patient notified",
    gatewayNode: "stripe-us-east-1",
    acquirer: "Stripe US",
    cardBrand: "Visa",
    cardLast4: "3395",
    region: "US-East",
    customerCountry: "US",
    latencyMs: 229,
    httpStatus: 402,
    threeDsStatus: "not_required",
    retryEligible: false,
    retryCount: 0,
    rootCauseId: "rc_customer_balance",
    playbookId: "pb_dunning_notification",
    timestamp: "2026-12-05T17:34:05Z",
  },
  {
    id: "tx_90495t",
    traceId: "tr_88f1c278",
    merchantId: "mrc_nordic_air",
    merchantName: "NordicAir Bookings",
    amountUsd: 1650.0,
    currency: "EUR",
    localAmount: 1525.0,
    status: "SUCCEEDED",
    failureCode: null,
    failureCategory: null,
    failureMessage: null,
    gatewayNode: "checkout-eu-central-1",
    acquirer: "Checkout.com EU",
    cardBrand: "Visa",
    cardLast4: "9104",
    region: "EU-Central",
    customerCountry: "FI",
    latencyMs: 284,
    httpStatus: 200,
    threeDsStatus: "frictionless",
    retryEligible: false,
    retryCount: 0,
    rootCauseId: null,
    playbookId: null,
    timestamp: "2026-12-05T17:44:58Z",
  },
  {
    id: "tx_90496u",
    traceId: "tr_88f1c283",
    merchantId: "mrc_aurora_health",
    merchantName: "Aurora Telehealth Pay",
    amountUsd: 420.0,
    currency: "USD",
    localAmount: 420.0,
    status: "SUCCEEDED",
    failureCode: null,
    failureCategory: null,
    failureMessage: null,
    gatewayNode: "stripe-us-east-1",
    acquirer: "Stripe US",
    cardBrand: "Amex",
    cardLast4: "1207",
    region: "US-East",
    customerCountry: "US",
    latencyMs: 198,
    httpStatus: 200,
    threeDsStatus: "not_required",
    retryEligible: false,
    retryCount: 0,
    rootCauseId: null,
    playbookId: null,
    timestamp: "2026-12-05T17:44:31Z",
  },
];

export const SYSTEM_LOGS: SystemEventLog[] = [
  {
    id: "evt_7101",
    timestamp: "2026-12-05T17:44:52Z",
    level: "CRITICAL",
    service: "egress-tls-mux",
    gatewayNode: "adyen-eu-west-1",
    traceId: "tr_88f1c201",
    transactionId: "tx_90481a",
    merchantId: "mrc_nordic_air",
    rootCauseId: "rc_gw_timeout_eu_west",
    eventCode: "TLS_POOL_EXHAUSTED",
    httpStatus: 504,
    durationMs: 5018,
    message: "Outbound TLS socket pool saturated on fra-edge-04 (512/512 active); aborting auth request.",
    metadata: { pod: "fra-edge-04-7b9d", poolSize: 512, queuedRequests: 148, retryable: true },
  },
  {
    id: "evt_7102",
    timestamp: "2026-12-05T17:44:19Z",
    level: "ERROR",
    service: "payment-router",
    gatewayNode: "adyen-eu-west-1",
    traceId: "tr_88f1c204",
    transactionId: "tx_90482c",
    merchantId: "mrc_veloce_retail",
    rootCauseId: "rc_gw_timeout_eu_west",
    eventCode: "GATEWAY_TIMEOUT",
    httpStatus: 504,
    durationMs: 5240,
    message: "Acquirer Adyen EU failed to acknowledge auth frame within 5000ms deadline.",
    metadata: { edgePop: "fra-edge-04", failoverCandidate: "checkout-eu-central-1", attempt: 2 },
  },
  {
    id: "evt_7103",
    timestamp: "2026-12-05T17:43:48Z",
    level: "ERROR",
    service: "3ds2-orchestrator",
    gatewayNode: "checkout-eu-central-1",
    traceId: "tr_88f1c209",
    transactionId: "tx_90483d",
    merchantId: "mrc_lumina_saas",
    rootCauseId: "rc_3ds_acs_stall",
    eventCode: "ACS_CHALLENGE_TIMEOUT",
    httpStatus: 504,
    durationMs: 3985,
    message: "Timeout awaiting CRes payload from acs.eurobank-auth.eu; TRA exemption not yet enabled.",
    metadata: { acsHost: "acs.eurobank-auth.eu", scaVersion: "2.2.0", traEligible: true },
  },
  {
    id: "evt_7104",
    timestamp: "2026-12-05T17:43:20Z",
    level: "WARN",
    service: "circuit-breaker",
    gatewayNode: "adyen-eu-west-1",
    traceId: "tr_sys_cb_902",
    transactionId: null,
    merchantId: null,
    rootCauseId: "rc_gw_timeout_eu_west",
    eventCode: "CIRCUIT_BREAKER_HALF_OPEN",
    httpStatus: null,
    durationMs: 12,
    message: "Gateway node adyen-eu-west-1 transitioned CLOSED -> HALF_OPEN after 24.6% 5xx rate.",
    metadata: { errorRatePct: 24.6, thresholdPct: 10.0, recommendedRoute: "checkout-eu-central-1" },
  },
  {
    id: "evt_7105",
    timestamp: "2026-12-05T17:43:11Z",
    level: "INFO",
    service: "issuer-response-classifier",
    gatewayNode: "stripe-us-east-1",
    traceId: "tr_88f1c212",
    transactionId: "tx_90484e",
    merchantId: "mrc_kinetix_gaming",
    rootCauseId: "rc_customer_balance",
    eventCode: "HARD_DECLINE_RC51",
    httpStatus: 402,
    durationMs: 214,
    message: "Classified RC51 INSUFFICIENT_FUNDS as non-infrastructure cardholder decline.",
    metadata: { isoCode: "51", retryRecommended: false },
  },
  {
    id: "evt_7106",
    timestamp: "2026-12-05T17:42:55Z",
    level: "WARN",
    service: "acs-webhook-router",
    gatewayNode: "checkout-eu-central-1",
    traceId: "tr_88f1c225",
    transactionId: "tx_90486g",
    merchantId: "mrc_veloce_retail",
    rootCauseId: "rc_3ds_acs_stall",
    eventCode: "NONCE_STALE_RETRY",
    httpStatus: 402,
    durationMs: 3820,
    message: "3DS2 directory server invalidated stale ACS challenge nonce after 3.8s delay.",
    metadata: { directoryServer: "visa-ds-eu", retryEligible: true },
  },
  {
    id: "evt_7107",
    timestamp: "2026-12-05T17:42:37Z",
    level: "CRITICAL",
    service: "payment-router",
    gatewayNode: "adyen-eu-west-1",
    traceId: "tr_88f1c218",
    transactionId: "tx_90485f",
    merchantId: "mrc_nordic_air",
    rootCauseId: "rc_gw_timeout_eu_west",
    eventCode: "SLA_LATENCY_BREACH",
    httpStatus: 504,
    durationMs: 5610,
    message: "Strategic merchant NordicAir transaction breached 5000ms SLA ceiling on adyen-eu-west-1.",
    metadata: { merchantTier: "Strategic", amountUsd: 2190, slaFloorPct: 96.5 },
  },
  {
    id: "evt_7108",
    timestamp: "2026-12-05T17:41:04Z",
    level: "WARN",
    service: "iso8583-bridge",
    gatewayNode: "worldpay-uk-1",
    traceId: "tr_88f1c230",
    transactionId: "tx_90487h",
    merchantId: "mrc_meridian_travel",
    rootCauseId: "rc_issuer_throttle",
    eventCode: "ISSUER_RC91_ENQUEUED",
    httpStatus: 503,
    durationMs: 1940,
    message: "Issuer switch returned RC91; transaction staged in smart-retry backoff queue (t+45s).",
    metadata: { backoffSec: 45, queueDepth: 23 },
  },
  {
    id: "evt_7109",
    timestamp: "2026-12-05T17:38:59Z",
    level: "ERROR",
    service: "3ds2-orchestrator",
    gatewayNode: "adyen-eu-west-1",
    traceId: "tr_88f1c247",
    transactionId: "tx_90490n",
    merchantId: "mrc_nordic_air",
    rootCauseId: "rc_3ds_acs_stall",
    eventCode: "ACS_METHOD_URL_TIMEOUT",
    httpStatus: 402,
    durationMs: 4120,
    message: "3DS2 method URL hidden iframe failed to resolve within 4000ms budget.",
    metadata: { customerCountry: "DK", cardBrand: "Mastercard" },
  },
  {
    id: "evt_7110",
    timestamp: "2026-12-05T17:40:28Z",
    level: "ERROR",
    service: "egress-tls-mux",
    gatewayNode: "adyen-eu-west-1",
    traceId: "tr_88f1c236",
    transactionId: "tx_90488k",
    merchantId: "mrc_meridian_travel",
    rootCauseId: "rc_gw_timeout_eu_west",
    eventCode: "TLS_HANDSHAKE_DEADLINE",
    httpStatus: 504,
    durationMs: 5390,
    message: "Fallback cross-region route landed on congested adyen-eu-west-1 VIP endpoint.",
    metadata: { vip: "198.51.100.42:443", handshakeMs: 5390 },
  },
  {
    id: "evt_7111",
    timestamp: "2026-12-05T17:39:42Z",
    level: "WARN",
    service: "risk-engine",
    gatewayNode: "stripe-us-east-1",
    traceId: "tr_88f1c241",
    transactionId: "tx_90489m",
    merchantId: "mrc_kinetix_gaming",
    rootCauseId: "rc_customer_balance",
    eventCode: "RISK_VELOCITY_HOLD",
    httpStatus: 403,
    durationMs: 268,
    message: "Risk score 84/100 exceeded digital-goods threshold; step-up verification issued.",
    metadata: { riskScore: 84, ruleId: "velocity_high_risk_bin_15m" },
  },
  {
    id: "evt_7112",
    timestamp: "2026-12-05T17:36:40Z",
    level: "WARN",
    service: "iso8583-bridge",
    gatewayNode: "worldpay-uk-1",
    traceId: "tr_88f1c259",
    transactionId: "tx_90492q",
    merchantId: "mrc_lumina_saas",
    rootCauseId: "rc_issuer_throttle",
    eventCode: "RECURRING_RETRY_STAGED",
    httpStatus: 503,
    durationMs: 1875,
    message: "B2B invoice charge queued for smart-retry on UK clearing window recovery.",
    metadata: { amountUsd: 4800, retryAttempt: 1 },
  },
  {
    id: "evt_7113",
    timestamp: "2026-12-05T17:35:12Z",
    level: "ERROR",
    service: "3ds2-orchestrator",
    gatewayNode: "checkout-eu-central-1",
    traceId: "tr_88f1c264",
    transactionId: "tx_90493r",
    merchantId: "mrc_lumina_saas",
    rootCauseId: "rc_3ds_acs_stall",
    eventCode: "ACS_UPSTREAM_504",
    httpStatus: 402,
    durationMs: 3910,
    message: "ACS gateway returned 504 during SCA challenge submission.",
    metadata: { traEligible: true, fallbackExemption: "low_risk_tra" },
  },
  {
    id: "evt_7114",
    timestamp: "2026-12-05T17:37:50Z",
    level: "CRITICAL",
    service: "egress-tls-mux",
    gatewayNode: "adyen-eu-west-1",
    traceId: "tr_88f1c252",
    transactionId: "tx_90491p",
    merchantId: "mrc_veloce_retail",
    rootCauseId: "rc_gw_timeout_eu_west",
    eventCode: "ACQUIRER_COMMIT_TIMEOUT",
    httpStatus: 504,
    durationMs: 5495,
    message: "Authorization commit frame stalled at 5,495ms; auto-failover guardrail ready.",
    metadata: { failoverTarget: "checkout-eu-central-1", safeToReroute: true },
  },
  {
    id: "evt_7115",
    timestamp: "2026-12-05T17:34:05Z",
    level: "INFO",
    service: "issuer-response-classifier",
    gatewayNode: "stripe-us-east-1",
    traceId: "tr_88f1c271",
    transactionId: "tx_90494s",
    merchantId: "mrc_aurora_health",
    rootCauseId: "rc_customer_balance",
    eventCode: "HSA_INSUFFICIENT_FUNDS",
    httpStatus: 402,
    durationMs: 229,
    message: "Healthy Stripe US corridor processed HSA balance decline without retry loop.",
    metadata: { cardType: "HSA_DEBIT" },
  },
  {
    id: "evt_7116",
    timestamp: "2026-12-05T17:44:58Z",
    level: "INFO",
    service: "payment-router",
    gatewayNode: "checkout-eu-central-1",
    traceId: "tr_88f1c278",
    transactionId: "tx_90495t",
    merchantId: "mrc_nordic_air",
    rootCauseId: null,
    eventCode: "CANARY_FAILOVER_OK",
    httpStatus: 200,
    durationMs: 284,
    message: "Canary traffic routed via checkout-eu-central-1 authorized cleanly in 284ms.",
    metadata: { canaryGroup: "eu-central-fallback", authSuccess: true },
  },
];

export const LATENCY_METRICS: LatencyMetricPoint[] = [
  {
    timeLabel: "16:50",
    timestamp: "2026-12-05T16:50:00Z",
    p50Ms: 185,
    p95Ms: 310,
    p99Ms: 520,
    authRatePct: 97.4,
    txPerMin: 1120,
    gatewayTimeouts: 4,
    threeDsFailures: 9,
    insufficientFunds: 13,
    issuerUnavailable: 3,
    succeededCount: 1091,
  },
  {
    timeLabel: "16:55",
    timestamp: "2026-12-05T16:55:00Z",
    p50Ms: 192,
    p95Ms: 325,
    p99Ms: 540,
    authRatePct: 97.3,
    txPerMin: 1145,
    gatewayTimeouts: 5,
    threeDsFailures: 10,
    insufficientFunds: 12,
    issuerUnavailable: 4,
    succeededCount: 1114,
  },
  {
    timeLabel: "17:00",
    timestamp: "2026-12-05T17:00:00Z",
    p50Ms: 190,
    p95Ms: 318,
    p99Ms: 535,
    authRatePct: 97.5,
    txPerMin: 1180,
    gatewayTimeouts: 4,
    threeDsFailures: 8,
    insufficientFunds: 14,
    issuerUnavailable: 3,
    succeededCount: 1151,
  },
  {
    timeLabel: "17:05",
    timestamp: "2026-12-05T17:05:00Z",
    p50Ms: 196,
    p95Ms: 340,
    p99Ms: 565,
    authRatePct: 97.2,
    txPerMin: 1205,
    gatewayTimeouts: 6,
    threeDsFailures: 11,
    insufficientFunds: 13,
    issuerUnavailable: 4,
    succeededCount: 1171,
  },
  {
    timeLabel: "17:10",
    timestamp: "2026-12-05T17:10:00Z",
    p50Ms: 204,
    p95Ms: 365,
    p99Ms: 610,
    authRatePct: 97.0,
    txPerMin: 1220,
    gatewayTimeouts: 8,
    threeDsFailures: 12,
    insufficientFunds: 12,
    issuerUnavailable: 5,
    succeededCount: 1183,
  },
  {
    timeLabel: "17:15",
    timestamp: "2026-12-05T17:15:00Z",
    p50Ms: 218,
    p95Ms: 410,
    p99Ms: 740,
    authRatePct: 96.6,
    txPerMin: 1240,
    gatewayTimeouts: 14,
    threeDsFailures: 13,
    insufficientFunds: 11,
    issuerUnavailable: 4,
    succeededCount: 1198,
  },
  {
    timeLabel: "17:20",
    timestamp: "2026-12-05T17:20:00Z",
    p50Ms: 265,
    p95Ms: 890,
    p99Ms: 1950,
    authRatePct: 94.8,
    txPerMin: 1255,
    gatewayTimeouts: 38,
    threeDsFailures: 14,
    insufficientFunds: 10,
    issuerUnavailable: 3,
    succeededCount: 1190,
  },
  {
    timeLabel: "17:25",
    timestamp: "2026-12-05T17:25:00Z",
    p50Ms: 490,
    p95Ms: 2840,
    p99Ms: 4620,
    authRatePct: 90.4,
    txPerMin: 1270,
    gatewayTimeouts: 88,
    threeDsFailures: 19,
    insufficientFunds: 11,
    issuerUnavailable: 4,
    succeededCount: 1148,
  },
  {
    timeLabel: "17:30",
    timestamp: "2026-12-05T17:30:00Z",
    p50Ms: 780,
    p95Ms: 4320,
    p99Ms: 5490,
    authRatePct: 86.2,
    txPerMin: 1290,
    gatewayTimeouts: 128,
    threeDsFailures: 31,
    insufficientFunds: 10,
    issuerUnavailable: 9,
    succeededCount: 1112,
  },
  {
    timeLabel: "17:35",
    timestamp: "2026-12-05T17:35:00Z",
    p50Ms: 920,
    p95Ms: 4980,
    p99Ms: 5680,
    authRatePct: 84.5,
    txPerMin: 1302,
    gatewayTimeouts: 142,
    threeDsFailures: 38,
    insufficientFunds: 11,
    issuerUnavailable: 11,
    succeededCount: 1100,
  },
  {
    timeLabel: "17:40",
    timestamp: "2026-12-05T17:40:00Z",
    p50Ms: 1040,
    p95Ms: 5360,
    p99Ms: 5890,
    authRatePct: 83.8,
    txPerMin: 1310,
    gatewayTimeouts: 151,
    threeDsFailures: 41,
    insufficientFunds: 10,
    issuerUnavailable: 10,
    succeededCount: 1098,
  },
  {
    timeLabel: "17:45",
    timestamp: "2026-12-05T17:45:00Z",
    p50Ms: 1085,
    p95Ms: 5420,
    p99Ms: 5940,
    authRatePct: 83.4,
    txPerMin: 1318,
    gatewayTimeouts: 156,
    threeDsFailures: 43,
    insufficientFunds: 11,
    issuerUnavailable: 9,
    succeededCount: 1099,
  },
];

export const GATEWAY_HEALTH: GatewayNodeHealth[] = [
  {
    gatewayNode: "adyen-eu-west-1",
    acquirer: "Adyen EU",
    region: "Frankfurt / EU-West",
    status: "degraded",
    p50Ms: 1420,
    p95Ms: 5420,
    errorRatePct: 24.6,
    capacityPct: 99,
    circuitBreakerState: "HALF_OPEN",
    activeTrafficSharePct: 38,
  },
  {
    gatewayNode: "checkout-eu-central-1",
    acquirer: "Checkout.com EU",
    region: "Amsterdam / EU-Central",
    status: "healthy",
    p50Ms: 195,
    p95Ms: 315,
    errorRatePct: 1.8,
    capacityPct: 44,
    circuitBreakerState: "CLOSED",
    activeTrafficSharePct: 22,
  },
  {
    gatewayNode: "worldpay-uk-1",
    acquirer: "Worldpay UK",
    region: "London / UK",
    status: "warning",
    p50Ms: 410,
    p95Ms: 1980,
    errorRatePct: 6.4,
    capacityPct: 67,
    circuitBreakerState: "CLOSED",
    activeTrafficSharePct: 16,
  },
  {
    gatewayNode: "stripe-us-east-1",
    acquirer: "Stripe US",
    region: "Virginia / US-East",
    status: "healthy",
    p50Ms: 148,
    p95Ms: 245,
    errorRatePct: 1.1,
    capacityPct: 39,
    circuitBreakerState: "CLOSED",
    activeTrafficSharePct: 24,
  },
];

export const REVENUE_KPIS: RevenueKpis = {
  snapshotTime: "2026-12-05T17:45:00Z",
  grossVolume24hUsd: 34820000,
  hourlyRunRateUsd: 1615000,
  revenueAtRiskUsd: 254450,
  recoverableRevenueUsd: 229200,
  estimatedLossPerMinUsd: 4240,
  globalAuthRatePct: 83.4,
  baselineAuthRatePct: 97.3,
  authRateDeltaPct: -13.9,
  activeIncidentsCount: 3,
  criticalMerchantsCount: 2,
  failedTxLastHour: 426,
  retryableTxCount: 381,
  avgGatewayLatencyMs: 1085,
  p95LatencyMs: 5420,
};

export const RESOLUTION_PLAYBOOKS: ResolutionPlaybook[] = [
  {
    id: "pb_failover_eu_west",
    title: "Shift EU-West Traffic to Checkout.com EU-Central",
    summary:
      "Drain adyen-eu-west-1 from 38% to 5% canary and reroute NordicAir, Veloce, and Meridian traffic to healthy checkout-eu-central-1 (56% spare headroom).",
    urgency: "critical",
    automated: true,
    ownerTeam: "Payments Core SRE",
    targetFailureCodes: ["GATEWAY_TIMEOUT"],
    rootCauseId: "rc_gw_timeout_eu_west",
    estimatedRecoveryUsd: 197650,
    estimatedRecoveryMinutes: 3,
    preconditions: [
      "Verify checkout-eu-central-1 capacity < 70% (currently 44%)",
      "Confirm canary tx_90495t authorization succeeded in < 350ms",
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Open Circuit & Drain fra-edge-04",
        action: "Lower adyen-eu-west-1 routing weight from 38% to 5% canary probe.",
        commandOrEndpoint: "POST /v1/routing/weights { node: 'adyen-eu-west-1', weight: 0.05 }",
        expectedOutcome: "Eliminates TLS pool queueing backlog within 45 seconds.",
        estimatedSeconds: 45,
        status: "recommended",
      },
      {
        stepNumber: 2,
        title: "Promote checkout-eu-central-1 Primary",
        action: "Reassign EU-West Visa/Mastercard BINs to checkout-eu-central-1 standby corridor.",
        commandOrEndpoint: "POST /v1/routing/failover { from: 'adyen-eu-west-1', to: 'checkout-eu-central-1' }",
        expectedOutcome: "Restores p95 latency below 350ms and auth rate > 96.8%.",
        estimatedSeconds: 60,
        status: "ready",
      },
      {
        stepNumber: 3,
        title: "Replay Retry-Eligible 504 Queue",
        action: "Drain 284 retry-eligible GATEWAY_TIMEOUT intents onto healthy EU-Central corridor.",
        commandOrEndpoint: "POST /v1/retries/batch { failureCode: 'GATEWAY_TIMEOUT', maxAgeMin: 25 }",
        expectedOutcome: "Recovers ~$197.6k of stalled hourly checkout volume.",
        estimatedSeconds: 75,
        status: "ready",
      },
    ],
    rollbackPlan:
      "Restore adyen-eu-west-1 weight to 38% incrementally (10% -> 25% -> 38%) once TLS pool utilization remains below 55% for 10 minutes.",
  },
  {
    id: "pb_3ds_soft_exemptions",
    title: "Enable PSD2 TRA Exemption for Stalled 3DS2 Flows",
    summary:
      "Apply Transaction Risk Analysis (TRA) low-risk exemptions on eligible EU transactions to bypass hanging EuroBank ACS challenge endpoints.",
    urgency: "high",
    automated: true,
    ownerTeam: "Authentication & Fraud Ops",
    targetFailureCodes: ["3DS_AUTH_FAILED"],
    rootCauseId: "rc_3ds_acs_stall",
    estimatedRecoveryUsd: 24800,
    estimatedRecoveryMinutes: 5,
    preconditions: [
      "Acquirer fraud rate < 0.13% for €100–€250 bracket and < 0.06% for €250–€500 bracket",
      "ACS timeout threshold exceeded 8% over trailing 10 minutes",
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Activate TRA Soft-Exemption Flag",
        action: "Inject PSD2 TRA exemption indicator on low-risk EU transactions when ACS p95 > 3.5s.",
        commandOrEndpoint: "PATCH /v1/3ds/policies/eu-tra { mode: 'adaptive_bypass', maxRiskScore: 30 }",
        expectedOutcome: "Routes 68% of eligible checkouts via frictionless SCA flow.",
        estimatedSeconds: 60,
        status: "recommended",
      },
      {
        stepNumber: 2,
        title: "Reduce ACS Challenge Timeout",
        action: "Tighten ACS CRes wait ceiling from 4000ms to 2200ms with automatic frictionless fallback.",
        commandOrEndpoint: "PATCH /v1/3ds/timeouts { cresDeadlineMs: 2200 }",
        expectedOutcome: "Prevents checkout cart abandonment during issuer ACS stalls.",
        estimatedSeconds: 30,
        status: "ready",
      },
    ],
    rollbackPlan: "Revert policy mode to 'strict_challenge' once acs.eurobank-auth.eu CRes success exceeds 98%.",
  },
  {
    id: "pb_smart_retry_queue",
    title: "Schedule Smart-Retry Wave for Issuer RC91",
    summary:
      "Hold ISSUER_UNAVAILABLE recurring billing payloads in jittered exponential backoff until UK clearing window stabilizes.",
    urgency: "normal",
    automated: true,
    ownerTeam: "Billing Reliability",
    targetFailureCodes: ["ISSUER_UNAVAILABLE"],
    rootCauseId: "rc_issuer_throttle",
    estimatedRecoveryUsd: 6750,
    estimatedRecoveryMinutes: 12,
    preconditions: ["Idempotency keys verified on all PENDING_RETRY records"],
    steps: [
      {
        stepNumber: 1,
        title: "Enable Jittered Retry Cadence",
        action: "Batch-schedule PENDING_RETRY invoices at +180s and +600s intervals.",
        commandOrEndpoint: "POST /v1/retries/schedule { failureCode: 'ISSUER_UNAVAILABLE', strategy: 'jitter_exp' }",
        expectedOutcome: "Avoids thundering-herd rejections on UK scheme switch.",
        estimatedSeconds: 30,
        status: "ready",
      },
    ],
    rollbackPlan: "Pause smart-retry worker if issuer RC91 responses persist above 10% after two waves.",
  },
  {
    id: "pb_dunning_notification",
    title: "Trigger Customer Self-Serve Card Update",
    summary:
      "Exclude organic INSUFFICIENT_FUNDS and RISK_HOLD declines from infra alerts and trigger automated dunning / step-up verification.",
    urgency: "normal",
    automated: false,
    ownerTeam: "Merchant Support Ops",
    targetFailureCodes: ["INSUFFICIENT_FUNDS", "RISK_HOLD"],
    rootCauseId: "rc_customer_balance",
    estimatedRecoveryUsd: 1250,
    estimatedRecoveryMinutes: 20,
    preconditions: ["Confirm decline is non-infrastructure via classifier telemetry"],
    steps: [
      {
        stepNumber: 1,
        title: "Dispatch Alternate Payment Link",
        action: "Send merchant-branded recovery link supporting Apple Pay / SEPA / alternate card.",
        commandOrEndpoint: "POST /v1/dunning/dispatch { categories: ['customer', 'risk'] }",
        expectedOutcome: "Recovers ~25% of soft cardholder declines without SRE intervention.",
        estimatedSeconds: 20,
        status: "optional",
      },
    ],
    rollbackPlan: "No infrastructure state changes required.",
  },
];

export const MOCK_OPS_DATA: FintechOpsDataset = {
  environment: "prod-global-payments",
  incidentId: "INC-4821",
  incidentHeadline:
    "EU-West Acquirer TLS Saturation & 3DS2 ACS Stalls Impacting 4 Enterprise Merchants",
  revenueKpis: REVENUE_KPIS,
  affectedMerchants: AFFECTED_MERCHANTS,
  rootCauses: ROOT_CAUSES,
  transactions: TRANSACTIONS,
  systemLogs: SYSTEM_LOGS,
  latencyMetrics: LATENCY_METRICS,
  gatewayHealth: GATEWAY_HEALTH,
  resolutionPlaybooks: RESOLUTION_PLAYBOOKS,
};

/**
 * Relational lookup helpers tying transactions, logs, root causes, merchants, and playbooks together.
 */
export function getLogsForTransaction(transactionId: string): SystemEventLog[] {
  const tx = TRANSACTIONS.find((item) => item.id === transactionId);
  if (!tx) return [];
  return SYSTEM_LOGS.filter(
    (log) => log.transactionId === tx.id || log.traceId === tx.traceId
  );
}

export function getTransactionsForRootCause(rootCauseId: string): PaymentTransaction[] {
  return TRANSACTIONS.filter((tx) => tx.rootCauseId === rootCauseId);
}

export function getPlaybookForRootCause(rootCauseId: string): ResolutionPlaybook | undefined {
  return RESOLUTION_PLAYBOOKS.find((pb) => pb.rootCauseId === rootCauseId);
}

export function getMerchantById(merchantId: string): AffectedMerchant | undefined {
  return AFFECTED_MERCHANTS.find((merchant) => merchant.id === merchantId);
}

import type {
  MarketCode,
  ScriptBinding,
  Strategy,
  StrategyType,
} from "../types/domain.ts";

export function formatCurrency(
  value: number | undefined,
  market: MarketCode,
): string {
  if (value === undefined || Number.isNaN(value)) {
    return "—";
  }
  const currencyPrefix =
    market === "NSE" || market === "BSE" ? "₹" : market === "FOREX" ? "" : "$";

  const maxFractionDigits =
    market === "FOREX" ? 4 : value >= 1000 ? 2 : value >= 1 ? 2 : 4;

  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: market === "FOREX" ? 4 : 2,
    maximumFractionDigits: maxFractionDigits,
  }).format(value);

  return `${currencyPrefix}${formatted}`;
}

export function formatRelativeTime(iso: string, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - Date.parse(iso)) / 1000));
  if (diffSec < 45) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export function formatClockTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function getCooldownRemainingMs(
  binding: ScriptBinding,
  nowMs = Date.now(),
): number {
  if (!binding.cooldownUntil) return 0;
  const remaining = Date.parse(binding.cooldownUntil) - nowMs;
  return remaining > 0 ? remaining : 0;
}

export function formatCooldownRemaining(remainingMs: number): string {
  if (remainingMs <= 0) return "Ready";
  const totalSec = Math.ceil(remainingMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}h ${remMins}m`;
  }
  if (mins > 0) {
    return `${mins}m ${String(secs).padStart(2, "0")}s`;
  }
  return `${secs}s`;
}

export function getStrategyTypeLabel(type: StrategyType): string {
  switch (type) {
    case "price_drawdown":
      return "Price / Drawdown";
    case "indicator_threshold":
      return "Indicator Spec";
    case "webhook_manual":
      return "Webhook / Manual";
  }
}

const ANCHOR_LABELS: Record<string, string> = {
  "52W_HIGH": "52W High",
  SESSION_OPEN: "Session Open",
  ATH: "All-Time High",
  FIXED_REFERENCE: "Fixed Ref",
};

const INDICATOR_LABELS: Record<string, string> = {
  RSI_14: "RSI(14)",
  EMA_20_50: "EMA 20/50",
  VWAP_DEV: "VWAP Dev %",
  MACD_HIST: "MACD Hist",
  SUPERTREND: "Supertrend",
};

const OPERATOR_LABELS: Record<string, string> = {
  LT: "<",
  LTE: "≤",
  GT: ">",
  GTE: "≥",
  CROSSES_ABOVE: "crosses above",
  CROSSES_BELOW: "crosses below",
};

export function summarizeStrategyRule(strategy: Strategy): string {
  if (strategy.type === "price_drawdown" && strategy.priceDrawdown) {
    const { anchor, thresholdPct, bounceConfirmPct, fixedReferencePrice } =
      strategy.priceDrawdown;
    const anchorLabel =
      anchor === "FIXED_REFERENCE" && fixedReferencePrice !== undefined
        ? `Ref ${fixedReferencePrice}`
        : (ANCHOR_LABELS[anchor] ?? anchor);
    const bounce = bounceConfirmPct ? ` · +${bounceConfirmPct}% bounce` : "";
    return `${thresholdPct >= 0 ? "-" : "+"}${Math.abs(thresholdPct)}% from ${anchorLabel}${bounce}`;
  }

  if (strategy.type === "indicator_threshold" && strategy.indicatorThreshold) {
    const { indicator, timeframe, operator, thresholdValue } =
      strategy.indicatorThreshold;
    return `${INDICATOR_LABELS[indicator] ?? indicator} (${timeframe}) ${OPERATOR_LABELS[operator] ?? operator} ${thresholdValue}`;
  }

  if (strategy.type === "webhook_manual" && strategy.webhookManual) {
    const { sourceLabel, webhookKey } = strategy.webhookManual;
    return `${sourceLabel} · key:${webhookKey}`;
  }

  return "Custom rule specification";
}

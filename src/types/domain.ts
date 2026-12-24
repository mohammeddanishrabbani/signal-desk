export type StrategyType =
  "price_drawdown" | "indicator_threshold" | "webhook_manual";

export type SideBias = "BUY" | "SELL" | "BOTH";

export type SignalSide = "BUY" | "SELL";

export type MarketCode = "NSE" | "BSE" | "NASDAQ" | "NYSE" | "CRYPTO" | "FOREX";

export type DrawdownAnchor =
  "52W_HIGH" | "SESSION_OPEN" | "ATH" | "FIXED_REFERENCE";

export interface PriceDrawdownConfig {
  anchor: DrawdownAnchor;
  thresholdPct: number;
  bounceConfirmPct?: number;
  fixedReferencePrice?: number;
}

export type IndicatorName =
  "RSI_14" | "EMA_20_50" | "VWAP_DEV" | "MACD_HIST" | "SUPERTREND";

export type IndicatorOperator =
  "LT" | "LTE" | "GT" | "GTE" | "CROSSES_ABOVE" | "CROSSES_BELOW";

export type Timeframe = "5m" | "15m" | "1H" | "4H" | "1D";

export interface IndicatorThresholdConfig {
  indicator: IndicatorName;
  timeframe: Timeframe;
  operator: IndicatorOperator;
  thresholdValue: number;
}

export interface WebhookManualConfig {
  sourceLabel: string;
  webhookKey: string;
  payloadHint: string;
}

export interface Strategy {
  id: string;
  name: string;
  description: string;
  type: StrategyType;
  sideBias: SideBias;
  cooldownMinutes: number;
  archived: boolean;
  priceDrawdown?: PriceDrawdownConfig;
  indicatorThreshold?: IndicatorThresholdConfig;
  webhookManual?: WebhookManualConfig;
  createdAt: string;
  updatedAt: string;
}

export interface Script {
  id: string;
  symbol: string;
  name?: string;
  market: MarketCode;
  referencePrice?: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type BindingState = "active" | "triggered" | "paused";

export interface ScriptBinding {
  id: string;
  scriptId: string;
  strategyId: string;
  state: BindingState;
  lastTriggeredAt?: string;
  lastSignalSide?: SignalSide;
  cooldownUntil?: string;
  customNote?: string;
  createdAt: string;
}

export interface SignalEvent {
  id: string;
  scriptId: string;
  symbol: string;
  market: MarketCode;
  strategyId: string;
  strategyName: string;
  strategyType: StrategyType;
  bindingId?: string;
  side: SignalSide;
  price?: number;
  triggerSummary: string;
  note: string;
  source: "curator_simulated" | "rule_engine" | "webhook";
  dispatchedAt: string;
}

export interface SubscriberMutes {
  mutedScriptIds: string[];
  mutedStrategyIds: string[];
}

export interface PushSubscriptionPayload {
  endpoint: string;
  expirationTime: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
  userAgent: string;
  mode: "web_push" | "simulated_stub";
  vapidPublicKeyStub: string;
  subscribedAt: string;
}

export interface PushSubscribeRequest {
  subscription: PushSubscriptionPayload | null;
  mutes: SubscriberMutes;
  enabled: boolean;
}

export interface PushSubscribeResponse {
  ok: boolean;
  subscriptionId: string;
  enabled: boolean;
  storedAt: string;
  mutes: SubscriberMutes;
}

export interface CreateStrategyInput {
  name: string;
  description: string;
  type: StrategyType;
  sideBias: SideBias;
  cooldownMinutes: number;
  priceDrawdown?: PriceDrawdownConfig;
  indicatorThreshold?: IndicatorThresholdConfig;
  webhookManual?: WebhookManualConfig;
}

export interface UpdateStrategyInput {
  id: string;
  name?: string;
  description?: string;
  type?: StrategyType;
  sideBias?: SideBias;
  cooldownMinutes?: number;
  archived?: boolean;
  priceDrawdown?: PriceDrawdownConfig;
  indicatorThreshold?: IndicatorThresholdConfig;
  webhookManual?: WebhookManualConfig;
}

export interface CreateScriptInput {
  symbol: string;
  name?: string;
  market: MarketCode;
  referencePrice?: number;
  notes: string;
}

export interface UpdateScriptInput {
  id: string;
  symbol?: string;
  name?: string;
  market?: MarketCode;
  referencePrice?: number;
  notes?: string;
}

export interface CreateBindingInput {
  scriptId: string;
  strategyId: string;
  customNote?: string;
}

export interface UpdateBindingInput {
  id: string;
  state?: BindingState;
  resetTrigger?: boolean;
  customNote?: string;
}

export interface DispatchSignalInput {
  scriptId: string;
  strategyId: string;
  side: SignalSide;
  price?: number;
  triggerSummary?: string;
  note: string;
  source?: SignalEvent["source"];
  overrideCooldown?: boolean;
}

export interface DispatchSignalResponse {
  signal: SignalEvent;
  updatedBinding?: ScriptBinding;
  cooldownWarning?: string;
  suppressedByMute: boolean;
}

export interface ApiAuditEntry {
  id: string;
  method: "GET" | "POST" | "PATCH" | "DELETE";
  endpoint: string;
  status: number;
  timestamp: string;
  requestBody?: unknown;
  responsePreview: unknown;
}

export interface SignalDeskStateSnapshot {
  strategies: Strategy[];
  scripts: Script[];
  bindings: ScriptBinding[];
  signals: SignalEvent[];
  mutes: SubscriberMutes;
  pushSubscription: PushSubscriptionPayload | null;
  pushEnabled: boolean;
}

import { useEffect, useState, type FormEvent } from "react";
import { Sheet } from "../layout/Sheet.tsx";
import type {
  CreateStrategyInput,
  DrawdownAnchor,
  IndicatorName,
  IndicatorOperator,
  SideBias,
  Strategy,
  StrategyType,
  Timeframe,
  UpdateStrategyInput,
} from "../../types/domain.ts";

interface StrategyEditorSheetProps {
  open: boolean;
  editingStrategy: Strategy | null;
  onClose: () => void;
  onCreate: (input: CreateStrategyInput) => Promise<unknown>;
  onUpdate: (input: UpdateStrategyInput) => Promise<unknown>;
}

const STRATEGY_TYPES: Array<{
  value: StrategyType;
  label: string;
  caption: string;
}> = [
  {
    value: "price_drawdown",
    label: "Price / Drawdown",
    caption: "Dip or move % vs anchor",
  },
  {
    value: "indicator_threshold",
    label: "Indicator Spec",
    caption: "RSI, EMA, VWAP, MACD",
  },
  {
    value: "webhook_manual",
    label: "Webhook / Manual",
    caption: "External or desk trigger",
  },
];

const SIDE_BIASES: Array<{ value: SideBias; label: string }> = [
  { value: "BUY", label: "Buy" },
  { value: "SELL", label: "Sell" },
  { value: "BOTH", label: "Both" },
];

export function StrategyEditorSheet({
  open,
  editingStrategy,
  onClose,
  onCreate,
  onUpdate,
}: StrategyEditorSheetProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<StrategyType>("price_drawdown");
  const [sideBias, setSideBias] = useState<SideBias>("BUY");
  const [cooldownMinutes, setCooldownMinutes] = useState("60");

  // Price / Drawdown fields
  const [anchor, setAnchor] = useState<DrawdownAnchor>("52W_HIGH");
  const [thresholdPct, setThresholdPct] = useState("5");
  const [bounceConfirmPct, setBounceConfirmPct] = useState("");
  const [fixedReferencePrice, setFixedReferencePrice] = useState("");

  // Indicator fields
  const [indicator, setIndicator] = useState<IndicatorName>("RSI_14");
  const [timeframe, setTimeframe] = useState<Timeframe>("1H");
  const [operator, setOperator] = useState<IndicatorOperator>("LTE");
  const [thresholdValue, setThresholdValue] = useState("30");

  // Webhook / Manual fields
  const [sourceLabel, setSourceLabel] = useState("TradingView / Desk");
  const [webhookKey, setWebhookKey] = useState("desk_signal_v1");
  const [payloadHint, setPayloadHint] = useState(
    "{ symbol, side, price, note }",
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingStrategy) {
      setName(editingStrategy.name);
      setDescription(editingStrategy.description);
      setType(editingStrategy.type);
      setSideBias(editingStrategy.sideBias);
      setCooldownMinutes(String(editingStrategy.cooldownMinutes));

      setAnchor(editingStrategy.priceDrawdown?.anchor ?? "52W_HIGH");
      setThresholdPct(String(editingStrategy.priceDrawdown?.thresholdPct ?? 5));
      setBounceConfirmPct(
        editingStrategy.priceDrawdown?.bounceConfirmPct !== undefined
          ? String(editingStrategy.priceDrawdown.bounceConfirmPct)
          : "",
      );
      setFixedReferencePrice(
        editingStrategy.priceDrawdown?.fixedReferencePrice !== undefined
          ? String(editingStrategy.priceDrawdown.fixedReferencePrice)
          : "",
      );

      setIndicator(editingStrategy.indicatorThreshold?.indicator ?? "RSI_14");
      setTimeframe(editingStrategy.indicatorThreshold?.timeframe ?? "1H");
      setOperator(editingStrategy.indicatorThreshold?.operator ?? "LTE");
      setThresholdValue(
        String(editingStrategy.indicatorThreshold?.thresholdValue ?? 30),
      );

      setSourceLabel(
        editingStrategy.webhookManual?.sourceLabel ?? "TradingView / Desk",
      );
      setWebhookKey(
        editingStrategy.webhookManual?.webhookKey ?? "desk_signal_v1",
      );
      setPayloadHint(
        editingStrategy.webhookManual?.payloadHint ??
          "{ symbol, side, price, note }",
      );
    } else {
      setName("");
      setDescription("");
      setType("price_drawdown");
      setSideBias("BUY");
      setCooldownMinutes("60");
      setAnchor("52W_HIGH");
      setThresholdPct("5");
      setBounceConfirmPct("");
      setFixedReferencePrice("");
      setIndicator("RSI_14");
      setTimeframe("1H");
      setOperator("LTE");
      setThresholdValue("30");
      setSourceLabel("TradingView / Desk");
      setWebhookKey("desk_signal_v1");
      setPayloadHint("{ symbol, side, price, note }");
    }
  }, [open, editingStrategy]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError("Give this strategy a concise name.");
      return;
    }

    const parsedCooldown = Number(cooldownMinutes);
    if (Number.isNaN(parsedCooldown) || parsedCooldown < 0) {
      setError("Cooldown minutes must be 0 or higher.");
      return;
    }

    const basePayload: CreateStrategyInput = {
      name: name.trim(),
      description: description.trim(),
      type,
      sideBias,
      cooldownMinutes: parsedCooldown,
      priceDrawdown:
        type === "price_drawdown"
          ? {
              anchor,
              thresholdPct: Number(thresholdPct) || 0,
              bounceConfirmPct: bounceConfirmPct
                ? Number(bounceConfirmPct)
                : undefined,
              fixedReferencePrice:
                anchor === "FIXED_REFERENCE" && fixedReferencePrice
                  ? Number(fixedReferencePrice)
                  : undefined,
            }
          : undefined,
      indicatorThreshold:
        type === "indicator_threshold"
          ? {
              indicator,
              timeframe,
              operator,
              thresholdValue: Number(thresholdValue) || 0,
            }
          : undefined,
      webhookManual:
        type === "webhook_manual"
          ? {
              sourceLabel: sourceLabel.trim() || "Manual Desk",
              webhookKey: webhookKey.trim() || "custom_hook",
              payloadHint: payloadHint.trim(),
            }
          : undefined,
    };

    setSubmitting(true);
    setError(null);
    try {
      if (editingStrategy) {
        await onUpdate({ id: editingStrategy.id, ...basePayload });
      } else {
        await onCreate(basePayload);
      }
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to save strategy.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={editingStrategy ? "Edit Strategy" : "New Reusable Strategy"}
      subtitle="Attach once created to any tracked script with independent trigger states."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="strategy-name-input"
            className="block text-xs font-medium text-slate-300"
          >
            Strategy Name
          </label>
          <input
            id="strategy-name-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Core Dip 5% Pullback"
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0F15] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
          />
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-300">
            Strategy Type
          </span>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {STRATEGY_TYPES.map((option) => {
              const selected = type === option.value;
              return (
                <button
                  key={option.value}
                  id={`strategy-type-${option.value}`}
                  type="button"
                  onClick={() => setType(option.value)}
                  className={`rounded-xl border px-2.5 py-2 text-left transition-colors ${
                    selected
                      ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-200"
                      : "border-white/[0.08] bg-[#0B0F15] text-slate-400 hover:border-white/15 hover:text-slate-200"
                  }`}
                >
                  <div className="text-xs font-semibold leading-tight">
                    {option.label}
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-500">
                    {option.caption}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Type-specific specification panel */}
        <div className="rounded-xl border border-white/[0.08] bg-[#0B0F15] p-3.5">
          <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Rule Specification
          </div>

          {type === "price_drawdown" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="strategy-anchor-select"
                  className="block text-[11px] text-slate-400"
                >
                  Reference Anchor
                </label>
                <select
                  id="strategy-anchor-select"
                  value={anchor}
                  onChange={(e) => setAnchor(e.target.value as DrawdownAnchor)}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-[#121821] px-2.5 py-2 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none"
                >
                  <option value="52W_HIGH">52-Week High</option>
                  <option value="SESSION_OPEN">Session Open</option>
                  <option value="ATH">All-Time High</option>
                  <option value="FIXED_REFERENCE">Fixed Price</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="strategy-drawdown-pct"
                  className="block text-[11px] text-slate-400"
                >
                  Drawdown / Move (%)
                </label>
                <input
                  id="strategy-drawdown-pct"
                  type="number"
                  step="0.1"
                  value={thresholdPct}
                  onChange={(e) => setThresholdPct(e.target.value)}
                  className="font-tabular mt-1 w-full rounded-lg border border-white/10 bg-[#121821] px-2.5 py-2 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="strategy-bounce-pct"
                  className="block text-[11px] text-slate-400"
                >
                  Bounce Confirm % (opt)
                </label>
                <input
                  id="strategy-bounce-pct"
                  type="number"
                  step="0.1"
                  value={bounceConfirmPct}
                  onChange={(e) => setBounceConfirmPct(e.target.value)}
                  placeholder="e.g. 0.4"
                  className="font-tabular mt-1 w-full rounded-lg border border-white/10 bg-[#121821] px-2.5 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
                />
              </div>
              {anchor === "FIXED_REFERENCE" && (
                <div>
                  <label
                    htmlFor="strategy-fixed-ref"
                    className="block text-[11px] text-slate-400"
                  >
                    Reference Price
                  </label>
                  <input
                    id="strategy-fixed-ref"
                    type="number"
                    step="0.01"
                    value={fixedReferencePrice}
                    onChange={(e) => setFixedReferencePrice(e.target.value)}
                    placeholder="e.g. 2950"
                    className="font-tabular mt-1 w-full rounded-lg border border-white/10 bg-[#121821] px-2.5 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
                  />
                </div>
              )}
            </div>
          )}

          {type === "indicator_threshold" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="strategy-indicator-select"
                  className="block text-[11px] text-slate-400"
                >
                  Indicator
                </label>
                <select
                  id="strategy-indicator-select"
                  value={indicator}
                  onChange={(e) =>
                    setIndicator(e.target.value as IndicatorName)
                  }
                  className="mt-1 w-full rounded-lg border border-white/10 bg-[#121821] px-2.5 py-2 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none"
                >
                  <option value="RSI_14">RSI (14)</option>
                  <option value="EMA_20_50">EMA 20 / 50</option>
                  <option value="VWAP_DEV">VWAP Deviation %</option>
                  <option value="MACD_HIST">MACD Histogram</option>
                  <option value="SUPERTREND">Supertrend</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="strategy-timeframe-select"
                  className="block text-[11px] text-slate-400"
                >
                  Timeframe
                </label>
                <select
                  id="strategy-timeframe-select"
                  value={timeframe}
                  onChange={(e) => setTimeframe(e.target.value as Timeframe)}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-[#121821] px-2.5 py-2 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none"
                >
                  <option value="5m">5m</option>
                  <option value="15m">15m</option>
                  <option value="1H">1H</option>
                  <option value="4H">4H</option>
                  <option value="1D">1D</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="strategy-operator-select"
                  className="block text-[11px] text-slate-400"
                >
                  Condition
                </label>
                <select
                  id="strategy-operator-select"
                  value={operator}
                  onChange={(e) =>
                    setOperator(e.target.value as IndicatorOperator)
                  }
                  className="mt-1 w-full rounded-lg border border-white/10 bg-[#121821] px-2.5 py-2 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none"
                >
                  <option value="LTE">≤ (At or below)</option>
                  <option value="LT">&lt; (Below)</option>
                  <option value="GTE">≥ (At or above)</option>
                  <option value="GT">&gt; (Above)</option>
                  <option value="CROSSES_ABOVE">Crosses Above</option>
                  <option value="CROSSES_BELOW">Crosses Below</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="strategy-threshold-val"
                  className="block text-[11px] text-slate-400"
                >
                  Threshold Value
                </label>
                <input
                  id="strategy-threshold-val"
                  type="number"
                  step="0.1"
                  value={thresholdValue}
                  onChange={(e) => setThresholdValue(e.target.value)}
                  className="font-tabular mt-1 w-full rounded-lg border border-white/10 bg-[#121821] px-2.5 py-2 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none"
                />
              </div>
            </div>
          )}

          {type === "webhook_manual" && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="strategy-webhook-source"
                    className="block text-[11px] text-slate-400"
                  >
                    Signal Source
                  </label>
                  <input
                    id="strategy-webhook-source"
                    type="text"
                    value={sourceLabel}
                    onChange={(e) => setSourceLabel(e.target.value)}
                    placeholder="TradingView / Desk"
                    className="mt-1 w-full rounded-lg border border-white/10 bg-[#121821] px-2.5 py-2 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="strategy-webhook-key"
                    className="block text-[11px] text-slate-400"
                  >
                    Webhook Key Slug
                  </label>
                  <input
                    id="strategy-webhook-key"
                    type="text"
                    value={webhookKey}
                    onChange={(e) => setWebhookKey(e.target.value)}
                    placeholder="tv_desk_v2"
                    className="font-tabular mt-1 w-full rounded-lg border border-white/10 bg-[#121821] px-2.5 py-2 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="strategy-webhook-hint"
                  className="block text-[11px] text-slate-400"
                >
                  Payload Contract Note
                </label>
                <input
                  id="strategy-webhook-hint"
                  type="text"
                  value={payloadHint}
                  onChange={(e) => setPayloadHint(e.target.value)}
                  className="font-tabular mt-1 w-full rounded-lg border border-white/10 bg-[#121821] px-2.5 py-2 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Side Bias + Cooldown */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <span className="block text-xs font-medium text-slate-300">
              Side Bias
            </span>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-xl border border-white/[0.08] bg-[#0B0F15] p-1">
              {SIDE_BIASES.map((option) => {
                const active = sideBias === option.value;
                const activeTone =
                  option.value === "BUY"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : option.value === "SELL"
                      ? "bg-rose-500/20 text-rose-300"
                      : "bg-white/10 text-slate-100";
                return (
                  <button
                    key={option.value}
                    id={`strategy-bias-${option.value.toLowerCase()}`}
                    type="button"
                    onClick={() => setSideBias(option.value)}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? activeTone
                        : "text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="strategy-cooldown-input"
              className="block text-xs font-medium text-slate-300"
            >
              Cooldown (minutes)
            </label>
            <input
              id="strategy-cooldown-input"
              type="number"
              min="0"
              step="5"
              value={cooldownMinutes}
              onChange={(e) => setCooldownMinutes(e.target.value)}
              className="font-tabular mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0F15] px-3.5 py-2 text-sm text-slate-100 focus:border-emerald-500/60 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="strategy-description-input"
            className="block text-xs font-medium text-slate-300"
          >
            Thesis / Execution Notes
          </label>
          <textarea
            id="strategy-description-input"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="How subscribers or the desk should act when this rule fires..."
            className="mt-1.5 w-full resize-none rounded-xl border border-white/10 bg-[#0B0F15] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.08] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/[0.05]"
          >
            Cancel
          </button>
          <button
            id="save-strategy-submit-btn"
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-50"
          >
            {submitting
              ? "Saving..."
              : editingStrategy
                ? "Save Changes"
                : "Create Strategy"}
          </button>
        </div>
      </form>
    </Sheet>
  );
}

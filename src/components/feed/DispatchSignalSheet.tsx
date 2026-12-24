import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertTriangle, Radio } from "lucide-react";
import { Sheet } from "../layout/Sheet.tsx";
import {
  formatCooldownRemaining,
  getCooldownRemainingMs,
  summarizeStrategyRule,
} from "../../utils/format.ts";
import type {
  DispatchSignalInput,
  Script,
  ScriptBinding,
  SignalSide,
  Strategy,
} from "../../types/domain.ts";

interface DispatchSignalSheetProps {
  open: boolean;
  scripts: Script[];
  strategies: Strategy[];
  bindings: ScriptBinding[];
  initialScriptId?: string;
  initialStrategyId?: string;
  onClose: () => void;
  onDispatch: (input: DispatchSignalInput) => Promise<void>;
}

export function DispatchSignalSheet({
  open,
  scripts,
  strategies,
  bindings,
  initialScriptId,
  initialStrategyId,
  onClose,
  onDispatch,
}: DispatchSignalSheetProps) {
  const activeStrategies = useMemo(
    () => strategies.filter((s) => !s.archived),
    [strategies],
  );

  const [scriptId, setScriptId] = useState("");
  const [strategyId, setStrategyId] = useState("");
  const [side, setSide] = useState<SignalSide>("BUY");
  const [price, setPrice] = useState("");
  const [note, setNote] = useState("");
  const [overrideCooldown, setOverrideCooldown] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setOverrideCooldown(false);

    const chosenScriptId = initialScriptId || scripts[0]?.id || "";
    setScriptId(chosenScriptId);

    const scriptBindings = bindings.filter(
      (b) => b.scriptId === chosenScriptId,
    );
    const chosenStrategyId =
      initialStrategyId ||
      scriptBindings[0]?.strategyId ||
      activeStrategies[0]?.id ||
      "";
    setStrategyId(chosenStrategyId);

    const scriptObj = scripts.find((s) => s.id === chosenScriptId);
    setPrice(
      scriptObj?.referencePrice !== undefined
        ? String(scriptObj.referencePrice)
        : "",
    );

    const stratObj = strategies.find((s) => s.id === chosenStrategyId);
    if (stratObj?.sideBias === "SELL") {
      setSide("SELL");
    } else {
      setSide("BUY");
    }
    setNote("");
  }, [
    open,
    initialScriptId,
    initialStrategyId,
    scripts,
    strategies,
    activeStrategies,
    bindings,
  ]);

  const selectedScript = scripts.find((s) => s.id === scriptId);
  const selectedStrategy = strategies.find((s) => s.id === strategyId);

  const matchingBinding = useMemo(
    () =>
      bindings.find(
        (b) => b.scriptId === scriptId && b.strategyId === strategyId,
      ),
    [bindings, scriptId, strategyId],
  );

  const cooldownRemainingMs = matchingBinding
    ? getCooldownRemainingMs(matchingBinding)
    : 0;

  const biasMismatch =
    selectedStrategy &&
    selectedStrategy.sideBias !== "BOTH" &&
    selectedStrategy.sideBias !== side;

  const handleScriptChange = (nextScriptId: string) => {
    setScriptId(nextScriptId);
    const nextScript = scripts.find((s) => s.id === nextScriptId);
    setPrice(
      nextScript?.referencePrice !== undefined
        ? String(nextScript.referencePrice)
        : "",
    );
    const attached = bindings.find((b) => b.scriptId === nextScriptId);
    if (attached) {
      setStrategyId(attached.strategyId);
      const strat = strategies.find((s) => s.id === attached.strategyId);
      if (strat?.sideBias === "SELL") setSide("SELL");
      if (strat?.sideBias === "BUY") setSide("BUY");
    }
  };

  const handleStrategyChange = (nextStrategyId: string) => {
    setStrategyId(nextStrategyId);
    const strat = strategies.find((s) => s.id === nextStrategyId);
    if (strat?.sideBias === "SELL") setSide("SELL");
    if (strat?.sideBias === "BUY") setSide("BUY");
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!scriptId || !strategyId) {
      setError("Select both a tracked script and a strategy.");
      return;
    }

    const parsedPrice = price.trim() ? Number(price) : undefined;
    if (parsedPrice !== undefined && Number.isNaN(parsedPrice)) {
      setError("Price must be a valid number.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onDispatch({
        scriptId,
        strategyId,
        side,
        price: parsedPrice,
        triggerSummary: selectedStrategy
          ? summarizeStrategyRule(selectedStrategy)
          : undefined,
        note:
          note.trim() ||
          `Curator simulated ${side} signal on ${selectedScript?.symbol ?? "script"}.`,
        source: "curator_simulated",
        overrideCooldown,
      });
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Unable to dispatch signal.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const attachedStrategyIds = new Set(
    bindings.filter((b) => b.scriptId === scriptId).map((b) => b.strategyId),
  );

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Simulate / Dispatch Signal"
      subtitle="Posts to /api/signals/dispatch, updates binding trigger state, and pushes to unmuted subscribers."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="dispatch-script-select"
              className="block text-xs font-medium text-slate-300"
            >
              Script
            </label>
            <select
              id="dispatch-script-select"
              value={scriptId}
              onChange={(e) => handleScriptChange(e.target.value)}
              className="font-tabular mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0F15] px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-500/60 focus:outline-none"
            >
              {scripts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.symbol} ({s.market})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="dispatch-strategy-select"
              className="block text-xs font-medium text-slate-300"
            >
              Strategy
            </label>
            <select
              id="dispatch-strategy-select"
              value={strategyId}
              onChange={(e) => handleStrategyChange(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0F15] px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-500/60 focus:outline-none"
            >
              {activeStrategies.map((s) => (
                <option key={s.id} value={s.id}>
                  {attachedStrategyIds.has(s.id) ? "★ " : ""}
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="block text-xs font-medium text-slate-300">
              Signal Side
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl border border-white/[0.08] bg-[#0B0F15] p-1">
              <button
                id="dispatch-side-buy"
                type="button"
                onClick={() => setSide("BUY")}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                  side === "BUY"
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                BUY
              </button>
              <button
                id="dispatch-side-sell"
                type="button"
                onClick={() => setSide("SELL")}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                  side === "SELL"
                    ? "bg-rose-500 text-slate-950"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                SELL
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="dispatch-price-input"
              className="block text-xs font-medium text-slate-300"
            >
              Trigger Price
            </label>
            <input
              id="dispatch-price-input"
              type="number"
              step="any"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Market price"
              className="font-tabular mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0F15] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
            />
          </div>
        </div>

        {biasMismatch && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>
              This strategy has a <strong>{selectedStrategy?.sideBias}</strong>{" "}
              bias; dispatching a <strong>{side}</strong> signal is allowed for
              curator testing.
            </span>
          </div>
        )}

        {cooldownRemainingMs > 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
            <div className="flex items-start gap-2 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              <div>
                <div className="font-semibold">
                  Binding in cooldown (
                  {formatCooldownRemaining(cooldownRemainingMs)} left)
                </div>
                <p className="mt-0.5 text-[11px] text-amber-200/80">
                  Cooldown protects subscribers from duplicate bursts. Override
                  only when testing.
                </p>
              </div>
            </div>
            <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-xs font-medium text-amber-100">
              <input
                id="dispatch-override-cooldown"
                type="checkbox"
                checked={overrideCooldown}
                onChange={(e) => setOverrideCooldown(e.target.checked)}
                className="h-4 w-4 rounded border-amber-400/50 bg-[#0B0F15] accent-amber-500"
              />
              Override active cooldown for this test dispatch
            </label>
          </div>
        )}

        <div>
          <label
            htmlFor="dispatch-note-input"
            className="block text-xs font-medium text-slate-300"
          >
            Broadcast Context / Curator Note
          </label>
          <textarea
            id="dispatch-note-input"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Clean -5.3% dip into demand zone; first scaling tranche."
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
            id="confirm-dispatch-signal-btn"
            type="submit"
            disabled={
              submitting || (cooldownRemainingMs > 0 && !overrideCooldown)
            }
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-slate-950 transition-colors disabled:opacity-40 ${
              side === "BUY"
                ? "bg-emerald-500 hover:bg-emerald-400"
                : "bg-rose-500 hover:bg-rose-400"
            }`}
          >
            <Radio className="h-4 w-4" />
            {submitting ? "Dispatching..." : `Dispatch ${side}`}
          </button>
        </div>
      </form>
    </Sheet>
  );
}

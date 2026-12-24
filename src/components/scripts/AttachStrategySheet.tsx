import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Sheet } from "../layout/Sheet.tsx";
import {
  getStrategyTypeLabel,
  summarizeStrategyRule,
} from "../../utils/format.ts";
import type { Script, ScriptBinding, Strategy } from "../../types/domain.ts";

interface AttachStrategySheetProps {
  open: boolean;
  script: Script | null;
  strategies: Strategy[];
  existingBindings: ScriptBinding[];
  onClose: () => void;
  onAttach: (scriptId: string, strategyIds: string[]) => Promise<unknown>;
}

export function AttachStrategySheet({
  open,
  script,
  strategies,
  existingBindings,
  onClose,
  onAttach,
}: AttachStrategySheetProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedIds([]);
    }
  }, [open, script?.id]);

  if (!script) return null;

  const attachedSet = new Set(
    existingBindings
      .filter((b) => b.scriptId === script.id)
      .map((b) => b.strategyId),
  );

  const availableStrategies = strategies.filter(
    (s) => !s.archived && !attachedSet.has(s.id),
  );

  const toggle = (strategyId: string) => {
    setSelectedIds((prev) =>
      prev.includes(strategyId)
        ? prev.filter((id) => id !== strategyId)
        : [...prev, strategyId],
    );
  };

  const handleAttach = async () => {
    if (selectedIds.length === 0) return;
    setSubmitting(true);
    try {
      await onAttach(script.id, selectedIds);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`Attach Strategies to ${script.symbol}`}
      subtitle={`Select one or more active strategies to bind to ${script.symbol} (${script.market}).`}
    >
      {availableStrategies.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#0B0F15] p-5 text-center">
          <p className="text-sm font-medium text-slate-200">
            All active strategies are already attached.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Create a new strategy in the Strategies tab to add more coverage.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {availableStrategies.map((strategy) => {
            const isSelected = selectedIds.includes(strategy.id);
            return (
              <button
                key={strategy.id}
                type="button"
                onClick={() => toggle(strategy.id)}
                className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                  isSelected
                    ? "border-emerald-500/50 bg-emerald-500/10"
                    : "border-white/[0.08] bg-[#0B0F15] hover:border-white/15"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                    isSelected
                      ? "border-emerald-400 bg-emerald-500 text-slate-950"
                      : "border-white/20 bg-transparent"
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-100">
                      {strategy.name}
                    </span>
                    <span className="font-tabular shrink-0 text-[10px] text-slate-400">
                      {strategy.sideBias} · {strategy.cooldownMinutes}m
                    </span>
                  </div>
                  <div className="font-tabular mt-1 text-[11px] text-slate-400">
                    {summarizeStrategyRule(strategy)}
                  </div>
                  <div className="mt-1 text-[10px] text-slate-500">
                    {getStrategyTypeLabel(strategy.type)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-white/[0.08] pt-4">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/[0.05]"
        >
          Cancel
        </button>
        <button
          id="confirm-attach-strategies-btn"
          type="button"
          disabled={selectedIds.length === 0 || submitting}
          onClick={() => void handleAttach()}
          className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-40"
        >
          {submitting ? "Attaching..." : `Attach (${selectedIds.length})`}
        </button>
      </div>
    </Sheet>
  );
}

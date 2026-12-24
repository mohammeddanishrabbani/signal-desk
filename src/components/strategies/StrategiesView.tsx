import { useMemo, useState } from "react";
import {
  Archive,
  Clock,
  Edit3,
  Link2,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  TrendingDown,
  Webhook,
} from "lucide-react";
import {
  getStrategyTypeLabel,
  summarizeStrategyRule,
} from "../../utils/format.ts";
import type {
  CreateStrategyInput,
  ScriptBinding,
  SideBias,
  Strategy,
  StrategyType,
  UpdateStrategyInput,
} from "../../types/domain.ts";
import { StrategyEditorSheet } from "./StrategyEditorSheet.tsx";

interface StrategiesViewProps {
  strategies: Strategy[];
  bindings: ScriptBinding[];
  onCreateStrategy: (input: CreateStrategyInput) => Promise<unknown>;
  onUpdateStrategy: (input: UpdateStrategyInput) => Promise<unknown>;
}

function getTypeIcon(type: StrategyType) {
  switch (type) {
    case "price_drawdown":
      return TrendingDown;
    case "indicator_threshold":
      return SlidersHorizontal;
    case "webhook_manual":
      return Webhook;
  }
}

function getBiasBadge(bias: SideBias) {
  switch (bias) {
    case "BUY":
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/25";
    case "SELL":
      return "bg-rose-500/15 text-rose-300 border-rose-500/25";
    case "BOTH":
      return "bg-slate-500/15 text-slate-200 border-white/10";
  }
}

export function StrategiesView({
  strategies,
  bindings,
  onCreateStrategy,
  onUpdateStrategy,
}: StrategiesViewProps) {
  const [showArchived, setShowArchived] = useState(false);
  const [typeFilter, setTypeFilter] = useState<StrategyType | "ALL">("ALL");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Strategy | null>(null);

  const bindingCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of bindings) {
      map.set(b.strategyId, (map.get(b.strategyId) ?? 0) + 1);
    }
    return map;
  }, [bindings]);

  const activeCount = strategies.filter((s) => !s.archived).length;
  const archivedCount = strategies.length - activeCount;

  const visibleStrategies = useMemo(() => {
    return strategies.filter((s) => {
      if (s.archived !== showArchived) return false;
      if (typeFilter !== "ALL" && s.type !== typeFilter) return false;
      return true;
    });
  }, [strategies, showArchived, typeFilter]);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-50">
            Strategies
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Reusable rule templates with side bias and per-binding cooldowns.
          </p>
        </div>
        <button
          id="new-strategy-btn"
          type="button"
          onClick={() => {
            setEditing(null);
            setEditorOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          New Strategy
        </button>
      </div>

      {/* Status + Type filter controls */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#0D1219] p-1">
          <button
            id="strategies-tab-active"
            type="button"
            onClick={() => setShowArchived(false)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              !showArchived
                ? "bg-white/10 text-slate-50"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Active ({activeCount})
          </button>
          <button
            id="strategies-tab-archived"
            type="button"
            onClick={() => setShowArchived(true)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              showArchived
                ? "bg-white/10 text-slate-50"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Archived ({archivedCount})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "ALL", label: "All Types" },
              { id: "price_drawdown", label: "Price / Dip" },
              { id: "indicator_threshold", label: "Indicator" },
              { id: "webhook_manual", label: "Webhook" },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setTypeFilter(chip.id)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                typeFilter === chip.id
                  ? "border-white/20 bg-white/10 text-slate-100"
                  : "border-white/[0.06] bg-transparent text-slate-400 hover:border-white/12 hover:text-slate-200"
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Strategy list */}
      {visibleStrategies.length === 0 ? (
        <div className="surface-card rounded-2xl p-8 text-center">
          <p className="text-sm font-medium text-slate-300">
            No {showArchived ? "archived" : "active"} strategies match this
            filter.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Create a reusable Price/Drawdown, Indicator, or Webhook rule to bind
            to your scripts.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {visibleStrategies.map((strategy) => {
            const Icon = getTypeIcon(strategy.type);
            const attachedCount = bindingCounts.get(strategy.id) ?? 0;

            return (
              <article
                key={strategy.id}
                className="surface-card flex flex-col justify-between rounded-2xl p-4 transition-colors hover:border-white/15"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400">
                      <Icon className="h-3.5 w-3.5 text-slate-400" />
                      <span>{getStrategyTypeLabel(strategy.type)}</span>
                    </div>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold tracking-wide ${getBiasBadge(
                        strategy.sideBias,
                      )}`}
                    >
                      {strategy.sideBias === "BOTH"
                        ? "BUY / SELL"
                        : strategy.sideBias}
                    </span>
                  </div>

                  <h2 className="mt-2 text-base font-semibold tracking-tight text-slate-100">
                    {strategy.name}
                  </h2>

                  <div className="font-tabular mt-2 rounded-lg border border-white/[0.06] bg-[#0A0E14] px-2.5 py-1.5 text-xs text-slate-200">
                    {summarizeStrategyRule(strategy)}
                  </div>

                  {strategy.description && (
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-400">
                      {strategy.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/[0.07] pt-3">
                  <div className="flex items-center gap-3 text-[11px] text-slate-400">
                    <span className="font-tabular inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-500" />
                      {strategy.cooldownMinutes}m cd
                    </span>
                    <span className="font-tabular inline-flex items-center gap-1">
                      <Link2 className="h-3.5 w-3.5 text-slate-500" />
                      {attachedCount}{" "}
                      {attachedCount === 1 ? "script" : "scripts"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(strategy);
                        setEditorOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-slate-100"
                    >
                      <Edit3 className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateStrategy({
                          id: strategy.id,
                          archived: !strategy.archived,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-slate-100"
                    >
                      {strategy.archived ? (
                        <>
                          <RotateCcw className="h-3 w-3" />
                          Restore
                        </>
                      ) : (
                        <>
                          <Archive className="h-3 w-3" />
                          Archive
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <StrategyEditorSheet
        open={editorOpen}
        editingStrategy={editing}
        onClose={() => setEditorOpen(false)}
        onCreate={onCreateStrategy}
        onUpdate={onUpdateStrategy}
      />
    </section>
  );
}

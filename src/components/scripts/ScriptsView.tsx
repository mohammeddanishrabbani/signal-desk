import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  Flame,
  Link2,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Trash2,
  Unlink,
} from "lucide-react";
import {
  formatCooldownRemaining,
  formatCurrency,
  formatRelativeTime,
  getCooldownRemainingMs,
  summarizeStrategyRule,
} from "../../utils/format.ts";
import type {
  BindingState,
  CreateScriptInput,
  Script,
  ScriptBinding,
  Strategy,
  UpdateBindingInput,
  UpdateScriptInput,
} from "../../types/domain.ts";
import { AttachStrategySheet } from "./AttachStrategySheet.tsx";
import { ScriptEditorSheet } from "./ScriptEditorSheet.tsx";

interface ScriptsViewProps {
  scripts: Script[];
  strategies: Strategy[];
  bindings: ScriptBinding[];
  onCreateScript: (input: CreateScriptInput) => Promise<unknown>;
  onUpdateScript: (input: UpdateScriptInput) => Promise<unknown>;
  onDeleteScript: (id: string) => Promise<unknown>;
  onAttachStrategies: (
    scriptId: string,
    strategyIds: string[],
  ) => Promise<unknown>;
  onUpdateBinding: (input: UpdateBindingInput) => Promise<unknown>;
  onDetachBinding: (bindingId: string) => Promise<unknown>;
  onQuickSimulate: (scriptId: string, strategyId: string) => void;
}

export function ScriptsView({
  scripts,
  strategies,
  bindings,
  onCreateScript,
  onUpdateScript,
  onDeleteScript,
  onAttachStrategies,
  onUpdateBinding,
  onDetachBinding,
  onQuickSimulate,
}: ScriptsViewProps) {
  const [stateFilter, setStateFilter] = useState<
    "ALL" | "active" | "triggered"
  >("ALL");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingScript, setEditingScript] = useState<Script | null>(null);
  const [attachingScript, setAttachingScript] = useState<Script | null>(null);

  // Live cooldown ticker every 10 seconds
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  const strategyMap = useMemo(() => {
    return new Map(strategies.map((s) => [s.id, s]));
  }, [strategies]);

  const counts = useMemo(() => {
    let active = 0;
    let triggered = 0;
    for (const b of bindings) {
      if (b.state === "triggered") triggered += 1;
      else if (b.state === "active") active += 1;
    }
    return { active, triggered, total: bindings.length };
  }, [bindings]);

  const visibleScripts = useMemo(() => {
    if (stateFilter === "ALL") return scripts;
    return scripts.filter((script) =>
      bindings.some((b) => b.scriptId === script.id && b.state === stateFilter),
    );
  }, [scripts, bindings, stateFilter]);

  const renderStateBadge = (binding: ScriptBinding) => {
    const remMs = getCooldownRemainingMs(binding, nowMs);
    if (binding.state === "triggered") {
      return (
        <span className="font-tabular inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
          <Flame className="h-3 w-3" />
          Triggered
          {remMs > 0
            ? ` · ${formatCooldownRemaining(remMs)}`
            : " · Cooldown done"}
        </span>
      );
    }
    if (binding.state === "paused") {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-slate-400">
          <Pause className="h-2.5 w-2.5" />
          Paused
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
        <CheckCircle2 className="h-3 w-3" />
        Active
      </span>
    );
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-50">
            Scripts &amp; Bindings
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Track symbols across markets, attach multiple strategies, and
            inspect live trigger states.
          </p>
        </div>
        <button
          id="add-script-btn"
          type="button"
          onClick={() => {
            setEditingScript(null);
            setEditorOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          Add Script
        </button>
      </div>

      {/* Compact state inspection bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#0D1219] p-1">
          {(
            [
              { id: "ALL", label: `All (${scripts.length})` },
              { id: "active", label: `Active (${counts.active})` },
              { id: "triggered", label: `Triggered (${counts.triggered})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              id={`bindings-filter-${tab.id}`}
              type="button"
              onClick={() => setStateFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                stateFilter === tab.id
                  ? "bg-white/10 text-slate-50"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="font-tabular text-xs text-slate-500">
          {counts.total} total bindings
        </div>
      </div>

      {/* Scripts list */}
      {visibleScripts.length === 0 ? (
        <div className="surface-card rounded-2xl p-8 text-center">
          <p className="text-sm font-medium text-slate-300">
            No scripts match this binding filter.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Add a symbol or switch back to All to inspect every binding.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {visibleScripts.map((script) => {
            const scriptBindings = bindings.filter(
              (b) =>
                b.scriptId === script.id &&
                (stateFilter === "ALL" || b.state === stateFilter),
            );
            const allScriptBindingsCount = bindings.filter(
              (b) => b.scriptId === script.id,
            ).length;

            return (
              <article
                key={script.id}
                className="surface-card rounded-2xl p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-tabular text-base font-semibold tracking-tight text-slate-50">
                        {script.symbol}
                      </h2>
                      <span className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-slate-300">
                        {script.market}
                      </span>
                      {script.referencePrice !== undefined && (
                        <span className="font-tabular text-xs font-medium text-slate-300">
                          {formatCurrency(script.referencePrice, script.market)}
                        </span>
                      )}
                    </div>
                    {script.name && (
                      <div className="mt-0.5 text-xs text-slate-400">
                        {script.name}
                      </div>
                    )}
                    {script.notes && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-400">
                        {script.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAttachingScript(script)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      Bind
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingScript(script);
                        setEditorOpen(true);
                      }}
                      aria-label={`Edit ${script.symbol}`}
                      className="rounded-lg border border-white/[0.08] p-1.5 text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-slate-100"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteScript(script.id)}
                      aria-label={`Remove ${script.symbol}`}
                      className="rounded-lg border border-white/[0.08] p-1.5 text-slate-500 transition-colors hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Bound strategies list */}
                <div className="mt-4 border-t border-white/[0.07] pt-3.5">
                  <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-slate-400">
                    <span>Attached Strategies ({allScriptBindingsCount})</span>
                    <span className="text-slate-500">State &amp; Actions</span>
                  </div>

                  {scriptBindings.length === 0 ? (
                    <div className="flex items-center justify-between rounded-xl border border-dashed border-white/10 bg-[#0A0E14] px-3.5 py-3 text-xs text-slate-500">
                      <span>No strategies attached yet.</span>
                      <button
                        type="button"
                        onClick={() => setAttachingScript(script)}
                        className="font-medium text-emerald-400 hover:text-emerald-300"
                      >
                        + Attach strategy
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.07] bg-[#0B0F15]">
                      {scriptBindings.map((binding) => {
                        const strategy = strategyMap.get(binding.strategyId);
                        const nextToggleState: BindingState =
                          binding.state === "paused" ? "active" : "paused";

                        return (
                          <div
                            key={binding.id}
                            className="flex flex-col gap-2.5 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-semibold text-slate-100">
                                  {strategy?.name ?? "Unknown strategy"}
                                </span>
                                {renderStateBadge(binding)}
                              </div>
                              <div className="font-tabular mt-1 text-[11px] text-slate-400">
                                {strategy
                                  ? summarizeStrategyRule(strategy)
                                  : "Rule removed"}
                                {binding.lastTriggeredAt && (
                                  <span className="ml-2 text-slate-500">
                                    · Last {binding.lastSignalSide ?? "signal"}{" "}
                                    {formatRelativeTime(
                                      binding.lastTriggeredAt,
                                      nowMs,
                                    )}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {binding.state === "triggered" ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void onUpdateBinding({
                                      id: binding.id,
                                      resetTrigger: true,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  Re-arm
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void onUpdateBinding({
                                      id: binding.id,
                                      state: nextToggleState,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:bg-white/[0.06]"
                                >
                                  {binding.state === "paused" ? (
                                    <>
                                      <Play className="h-3 w-3" />
                                      Resume
                                    </>
                                  ) : (
                                    <>
                                      <Pause className="h-3 w-3" />
                                      Pause
                                    </>
                                  )}
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() =>
                                  onQuickSimulate(script.id, binding.strategyId)
                                }
                                title="Simulate signal for this binding"
                                className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-emerald-500/35 hover:text-emerald-300"
                              >
                                <Radio className="h-3 w-3" />
                                Test
                              </button>

                              <button
                                type="button"
                                onClick={() => void onDetachBinding(binding.id)}
                                aria-label="Detach strategy"
                                title="Detach strategy"
                                className="rounded-lg border border-white/[0.08] p-1 text-slate-500 transition-colors hover:border-rose-500/30 hover:text-rose-300"
                              >
                                <Unlink className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ScriptEditorSheet
        open={editorOpen}
        editingScript={editingScript}
        onClose={() => setEditorOpen(false)}
        onCreate={onCreateScript}
        onUpdate={onUpdateScript}
      />

      <AttachStrategySheet
        open={attachingScript !== null}
        script={attachingScript}
        strategies={strategies}
        existingBindings={bindings}
        onClose={() => setAttachingScript(null)}
        onAttach={onAttachStrategies}
      />
    </section>
  );
}

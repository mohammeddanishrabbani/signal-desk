import { Volume2, VolumeX } from "lucide-react";
import { Sheet } from "../layout/Sheet.tsx";
import type { Script, Strategy, SubscriberMutes } from "../../types/domain.ts";

interface MuteControlsSheetProps {
  open: boolean;
  scripts: Script[];
  strategies: Strategy[];
  mutes: SubscriberMutes;
  onClose: () => void;
  onToggleMuteScript: (scriptId: string) => Promise<void>;
  onToggleMuteStrategy: (strategyId: string) => Promise<void>;
}

export function MuteControlsSheet({
  open,
  scripts,
  strategies,
  mutes,
  onClose,
  onToggleMuteScript,
  onToggleMuteStrategy,
}: MuteControlsSheetProps) {
  const activeStrategies = strategies.filter((s) => !s.archived);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Subscriber Mute Controls"
      subtitle="Mute individual scripts or strategies. Changes sync to /api/push/subscribe."
    >
      <div className="space-y-5">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Scripts ({mutes.mutedScriptIds.length} muted)
            </h3>
          </div>
          <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0B0F15]">
            {scripts.map((script) => {
              const muted = mutes.mutedScriptIds.includes(script.id);
              return (
                <div
                  key={script.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-tabular text-sm font-semibold text-slate-100">
                        {script.symbol}
                      </span>
                      <span className="text-[10px] font-medium text-slate-500">
                        {script.market}
                      </span>
                    </div>
                    {script.name && (
                      <div className="truncate text-[11px] text-slate-500">
                        {script.name}
                      </div>
                    )}
                  </div>
                  <button
                    id={`mute-script-toggle-${script.id}`}
                    type="button"
                    onClick={() => void onToggleMuteScript(script.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      muted
                        ? "border-amber-500/35 bg-amber-500/15 text-amber-300"
                        : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
                    }`}
                  >
                    {muted ? (
                      <>
                        <VolumeX className="h-3.5 w-3.5" />
                        Muted
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                        Live
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Strategies ({mutes.mutedStrategyIds.length} muted)
            </h3>
          </div>
          <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0B0F15]">
            {activeStrategies.map((strategy) => {
              const muted = mutes.mutedStrategyIds.includes(strategy.id);
              return (
                <div
                  key={strategy.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-100">
                      {strategy.name}
                    </div>
                    <div className="font-tabular text-[11px] text-slate-500">
                      {strategy.sideBias} · {strategy.cooldownMinutes}m cooldown
                    </div>
                  </div>
                  <button
                    id={`mute-strategy-toggle-${strategy.id}`}
                    type="button"
                    onClick={() => void onToggleMuteStrategy(strategy.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      muted
                        ? "border-amber-500/35 bg-amber-500/15 text-amber-300"
                        : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
                    }`}
                  >
                    {muted ? (
                      <>
                        <VolumeX className="h-3.5 w-3.5" />
                        Muted
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                        Live
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Sheet>
  );
}

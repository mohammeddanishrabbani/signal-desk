import { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BellOff,
  Eye,
  EyeOff,
  Radio,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  formatClockTime,
  formatCurrency,
  formatRelativeTime,
  getStrategyTypeLabel,
} from "../../utils/format.ts";
import type {
  Script,
  SignalEvent,
  SignalSide,
  Strategy,
  SubscriberMutes,
} from "../../types/domain.ts";
import { MuteControlsSheet } from "./MuteControlsSheet.tsx";

export type FeedPerspective = "curator" | "subscriber";

interface SignalFeedViewProps {
  signals: SignalEvent[];
  scripts: Script[];
  strategies: Strategy[];
  mutes: SubscriberMutes;
  onOpenDispatch: () => void;
  onToggleMuteScript: (scriptId: string) => Promise<void>;
  onToggleMuteStrategy: (strategyId: string) => Promise<void>;
}

export function SignalFeedView({
  signals,
  scripts,
  strategies,
  mutes,
  onOpenDispatch,
  onToggleMuteScript,
  onToggleMuteStrategy,
}: SignalFeedViewProps) {
  const [perspective, setPerspective] = useState<FeedPerspective>("curator");
  const [sideFilter, setSideFilter] = useState<"ALL" | SignalSide>("ALL");
  const [scriptFilter, setScriptFilter] = useState<string>("ALL");
  const [hideMuted, setHideMuted] = useState(false);
  const [muteSheetOpen, setMuteSheetOpen] = useState(false);

  const mutedTotal =
    mutes.mutedScriptIds.length + mutes.mutedStrategyIds.length;

  const isSignalMuted = (signal: SignalEvent) =>
    mutes.mutedScriptIds.includes(signal.scriptId) ||
    mutes.mutedStrategyIds.includes(signal.strategyId);

  const filteredSignals = useMemo(() => {
    return signals.filter((sig) => {
      if (sideFilter !== "ALL" && sig.side !== sideFilter) return false;
      if (scriptFilter !== "ALL" && sig.scriptId !== scriptFilter) return false;
      if (perspective === "subscriber" && hideMuted && isSignalMuted(sig)) {
        return false;
      }
      return true;
    });
  }, [signals, sideFilter, scriptFilter, perspective, hideMuted, mutes]);

  const buyCount = signals.filter((s) => s.side === "BUY").length;
  const sellCount = signals.filter((s) => s.side === "SELL").length;

  return (
    <section className="space-y-4">
      {/* Header + Perspective Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-50">
            Signal Feed
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            {perspective === "curator"
              ? "Curator desk timeline with live simulation & broadcast controls."
              : "Subscriber stream with per-script and per-strategy mute filters."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#0D1219] p-1">
            <button
              id="feed-mode-curator"
              type="button"
              onClick={() => setPerspective("curator")}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                perspective === "curator"
                  ? "bg-white/10 text-slate-50"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Curator
            </button>
            <button
              id="feed-mode-subscriber"
              type="button"
              onClick={() => setPerspective("subscriber")}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                perspective === "subscriber"
                  ? "bg-white/10 text-slate-50"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Subscriber
              {mutedTotal > 0 && (
                <span className="font-tabular ml-1.5 rounded bg-amber-500/20 px-1 py-0.5 text-[10px] text-amber-300">
                  {mutedTotal}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Role-specific Action Strip */}
      {perspective === "curator" ? (
        <div className="surface-elevated flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-400">
              <Radio className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-medium text-slate-100">
                Curator Broadcast Desk
              </div>
              <div className="font-tabular text-[11px] text-slate-400">
                {buyCount} Buy · {sellCount} Sell dispatches in timeline
              </div>
            </div>
          </div>
          <button
            id="feed-simulate-dispatch-btn"
            type="button"
            onClick={onOpenDispatch}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
          >
            <Radio className="h-3.5 w-3.5" />
            Simulate / Dispatch Signal
          </button>
        </div>
      ) : (
        <div className="surface-elevated flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-slate-300">
              <BellOff className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-medium text-slate-100">
                Subscriber Mute Rules
              </div>
              <div className="text-[11px] text-slate-400">
                {mutedTotal === 0
                  ? "Receiving all script & strategy broadcasts."
                  : `${mutes.mutedScriptIds.length} script(s) and ${mutes.mutedStrategyIds.length} strategy(ies) muted.`}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              id="subscriber-hide-muted-btn"
              type="button"
              onClick={() => setHideMuted((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                hideMuted
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                  : "border-white/10 text-slate-300 hover:bg-white/[0.05]"
              }`}
            >
              {hideMuted ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  Hiding muted
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  Showing muted
                </>
              )}
            </button>
            <button
              id="open-mute-controls-btn"
              type="button"
              onClick={() => setMuteSheetOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-white/[0.1]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Manage Mutes
            </button>
          </div>
        </div>
      )}

      {/* Compact Timeline Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {(["ALL", "BUY", "SELL"] as const).map((side) => {
            const active = sideFilter === side;
            const tone =
              side === "BUY"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : side === "SELL"
                  ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                  : "border-white/20 bg-white/10 text-slate-100";
            return (
              <button
                key={side}
                id={`feed-filter-${side.toLowerCase()}`}
                type="button"
                onClick={() => setSideFilter(side)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? tone
                    : "border-white/[0.07] text-slate-400 hover:border-white/15 hover:text-slate-200"
                }`}
              >
                {side === "ALL" ? "All Sides" : side}
              </button>
            );
          })}
        </div>

        <select
          id="feed-script-filter"
          aria-label="Filter signals by script"
          value={scriptFilter}
          onChange={(e) => setScriptFilter(e.target.value)}
          className="font-tabular rounded-lg border border-white/10 bg-[#0D1219] px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500/60 focus:outline-none"
        >
          <option value="ALL">All Scripts</option>
          {scripts.map((s) => (
            <option key={s.id} value={s.id}>
              {s.symbol} ({s.market})
            </option>
          ))}
        </select>
      </div>

      {/* Live Timeline Cards */}
      {filteredSignals.length === 0 ? (
        <div className="surface-card rounded-2xl p-8 text-center">
          <p className="text-sm font-medium text-slate-300">
            No signals match your current filters.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Clear filters or dispatch a simulated Buy/Sell signal to test the
            timeline.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSignals.map((signal) => {
            const isBuy = signal.side === "BUY";
            const scriptMuted = mutes.mutedScriptIds.includes(signal.scriptId);
            const strategyMuted = mutes.mutedStrategyIds.includes(
              signal.strategyId,
            );
            const muted = scriptMuted || strategyMuted;

            return (
              <article
                key={signal.id}
                className={`surface-card relative overflow-hidden rounded-2xl p-4 transition-opacity ${
                  perspective === "subscriber" && muted ? "opacity-55" : ""
                }`}
              >
                {/* Crisp left side indicator bar */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 w-1 ${
                    isBuy ? "bg-emerald-500" : "bg-rose-500"
                  }`}
                />

                <div className="pl-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide ${
                          isBuy
                            ? "bg-emerald-500/18 text-emerald-300"
                            : "bg-rose-500/18 text-rose-300"
                        }`}
                      >
                        {isBuy ? (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDownRight className="h-3.5 w-3.5" />
                        )}
                        {signal.side}
                      </span>

                      <span className="font-tabular text-base font-semibold tracking-tight text-slate-50">
                        {signal.symbol}
                      </span>

                      <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                        {signal.market}
                      </span>

                      {muted && (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                          <VolumeX className="h-2.5 w-2.5" />
                          Muted
                        </span>
                      )}
                    </div>

                    <div className="text-right">
                      {signal.price !== undefined && (
                        <div className="font-tabular text-sm font-semibold text-slate-100">
                          {formatCurrency(signal.price, signal.market)}
                        </div>
                      )}
                      <div className="font-tabular text-[11px] text-slate-500">
                        {formatRelativeTime(signal.dispatchedAt)} ·{" "}
                        {formatClockTime(signal.dispatchedAt)}
                      </div>
                    </div>
                  </div>

                  {/* Strategy & trigger summary */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-medium text-slate-200">
                      {signal.strategyName}
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="font-tabular rounded bg-[#0A0E14] px-2 py-0.5 text-[11px] text-slate-300">
                      {signal.triggerSummary}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {getStrategyTypeLabel(signal.strategyType)}
                    </span>
                  </div>

                  {/* Note */}
                  {signal.note && (
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      {signal.note}
                    </p>
                  )}

                  {/* Footer metadata / Subscriber inline mutes */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5 text-[11px]">
                    <span className="text-slate-500">
                      Source:{" "}
                      <span className="text-slate-400">
                        {signal.source === "curator_simulated"
                          ? "Curator Broadcast"
                          : signal.source === "webhook"
                            ? "Webhook"
                            : "Rule Engine"}
                      </span>
                    </span>

                    {perspective === "subscriber" && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void onToggleMuteScript(signal.scriptId)
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                            scriptMuted
                              ? "border-amber-500/35 bg-amber-500/15 text-amber-300"
                              : "border-white/[0.08] text-slate-400 hover:bg-white/[0.05] hover:text-slate-200"
                          }`}
                        >
                          {scriptMuted ? (
                            <VolumeX className="h-3 w-3" />
                          ) : (
                            <Volume2 className="h-3 w-3" />
                          )}
                          {scriptMuted ? "Unmute" : "Mute"} {signal.symbol}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void onToggleMuteStrategy(signal.strategyId)
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                            strategyMuted
                              ? "border-amber-500/35 bg-amber-500/15 text-amber-300"
                              : "border-white/[0.08] text-slate-400 hover:bg-white/[0.05] hover:text-slate-200"
                          }`}
                        >
                          {strategyMuted ? (
                            <VolumeX className="h-3 w-3" />
                          ) : (
                            <Volume2 className="h-3 w-3" />
                          )}
                          {strategyMuted ? "Unmute Rule" : "Mute Rule"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <MuteControlsSheet
        open={muteSheetOpen}
        scripts={scripts}
        strategies={strategies}
        mutes={mutes}
        onClose={() => setMuteSheetOpen(false)}
        onToggleMuteScript={onToggleMuteScript}
        onToggleMuteStrategy={onToggleMuteStrategy}
      />
    </section>
  );
}

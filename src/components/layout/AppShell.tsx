import { Activity, Bell, Layers, Radio, SlidersHorizontal } from "lucide-react";
import type { ReactNode } from "react";

export type NavTab = "feed" | "scripts" | "strategies" | "alerts";

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onQuickDispatch: () => void;
  triggeredCount: number;
  pushEnabled: boolean;
  mutedTotal: number;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  shortLabel: string;
  icon: typeof Activity;
}> = [
  { id: "feed", label: "Signal Feed", shortLabel: "Feed", icon: Activity },
  {
    id: "scripts",
    label: "Scripts & Bindings",
    shortLabel: "Scripts",
    icon: Layers,
  },
  {
    id: "strategies",
    label: "Strategies",
    shortLabel: "Strategies",
    icon: SlidersHorizontal,
  },
  { id: "alerts", label: "PWA & Alerts", shortLabel: "Alerts", icon: Bell },
];

export function AppShell({
  activeTab,
  onSelectTab,
  onQuickDispatch,
  triggeredCount,
  pushEnabled,
  mutedTotal,
  children,
}: AppShellProps) {
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      {/* Desktop Side Rail */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-white/[0.07] lg:bg-[#0C1016]">
        <div className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-4">
          <img
            src={`${import.meta.env.BASE_URL}icons/icon-192.svg`}
            alt="Signal Desk"
            className="h-8 w-8 rounded-lg"
          />
          <div className="min-w-0">
            <div className="text-sm font-semibold tracking-tight text-slate-100">
              Signal Desk
            </div>
            <div className="text-[11px] text-slate-400">
              Evolved from Dip Notifier
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-desktop-${item.id}`}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-white/[0.08] text-slate-50"
                    : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? "text-emerald-400" : "text-slate-500"
                    }`}
                  />
                  {item.label}
                </span>
                {item.id === "scripts" && triggeredCount > 0 && (
                  <span className="font-tabular rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium text-amber-300">
                    {triggeredCount}
                  </span>
                )}
                {item.id === "alerts" && (
                  <span
                    className={`h-2 w-2 rounded-full ${
                      pushEnabled ? "bg-emerald-400" : "bg-slate-600"
                    }`}
                    title={pushEnabled ? "Push active" : "Push not enabled"}
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/[0.07] p-3">
          <button
            id="desktop-quick-dispatch-btn"
            type="button"
            onClick={onQuickDispatch}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-3.5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
          >
            <Radio className="h-4 w-4" />
            Dispatch Signal
          </button>
          <div className="mt-3 flex items-center justify-between px-1 text-[11px] text-slate-500">
            <span>
              {mutedTotal > 0 ? `${mutedTotal} muted` : "All alerts live"}
            </span>
            <span className="font-tabular">PWA · Stub API</span>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Mobile + Tablet Top Header */}
        <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#090C10]/90 backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <img
                src={`${import.meta.env.BASE_URL}icons/icon-192.svg`}
                alt="Signal Desk"
                className="h-7 w-7 rounded-lg"
              />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold tracking-tight text-slate-100">
                    Signal Desk
                  </span>
                  {triggeredCount > 0 && (
                    <span className="font-tabular rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                      {triggeredCount} trig
                    </span>
                  )}
                </div>
                <p className="text-[11px] leading-tight text-slate-500">
                  Dip Notifier · Multi-Strategy
                </p>
              </div>
            </div>

            <button
              id="mobile-quick-dispatch-btn"
              type="button"
              onClick={onQuickDispatch}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 active:scale-[0.98]"
            >
              <Radio className="h-3.5 w-3.5" />
              Dispatch
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-24 pt-4 sm:px-6 sm:pt-6 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-[#0B0F15]/95 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 px-2 pt-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-mobile-${item.id}`}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors ${
                  isActive
                    ? "text-emerald-400"
                    : "text-slate-500 hover:text-slate-300"
                }`}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" />
                  {item.id === "scripts" && triggeredCount > 0 && (
                    <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 font-mono text-[9px] font-bold text-slate-950">
                      {triggeredCount}
                    </span>
                  )}
                  {item.id === "alerts" && pushEnabled && (
                    <span className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#0B0F15]" />
                  )}
                </span>
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

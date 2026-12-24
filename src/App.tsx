import { useMemo, useState } from "react";
import { AppShell, type NavTab } from "./components/layout/AppShell.tsx";
import { DispatchSignalSheet } from "./components/feed/DispatchSignalSheet.tsx";
import { SignalFeedView } from "./components/feed/SignalFeedView.tsx";
import { AlertsSetupView } from "./components/pwa/AlertsSetupView.tsx";
import { ToastBanner } from "./components/pwa/ToastBanner.tsx";
import { ScriptsView } from "./components/scripts/ScriptsView.tsx";
import { StrategiesView } from "./components/strategies/StrategiesView.tsx";
import { usePushNotifications } from "./hooks/usePushNotifications.ts";
import { useSignalDeskStore } from "./hooks/useSignalDeskStore.ts";
import { formatCurrency } from "./utils/format.ts";
import type { DispatchSignalInput } from "./types/domain.ts";

function resolveInitialTab(): NavTab {
  if (typeof window === "undefined") return "feed";
  const param = new URLSearchParams(window.location.search).get("tab");
  if (
    param === "feed" ||
    param === "scripts" ||
    param === "strategies" ||
    param === "alerts"
  ) {
    return param;
  }
  return "feed";
}

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>(resolveInitialTab);
  const [dispatchSheetOpen, setDispatchSheetOpen] = useState(false);
  const [dispatchPreset, setDispatchPreset] = useState<{
    scriptId?: string;
    strategyId?: string;
  }>({});

  const store = useSignalDeskStore();
  const push = usePushNotifications();

  const triggeredCount = useMemo(
    () => store.bindings.filter((b) => b.state === "triggered").length,
    [store.bindings],
  );

  const mutedTotal =
    store.mutes.mutedScriptIds.length + store.mutes.mutedStrategyIds.length;

  const openDispatch = (scriptId?: string, strategyId?: string) => {
    setDispatchPreset({ scriptId, strategyId });
    setDispatchSheetOpen(true);
  };

  const handleDispatchSignal = async (input: DispatchSignalInput) => {
    const res = await store.dispatchSignal(input);
    const { signal, suppressedByMute, cooldownWarning } = res;
    const priceLabel =
      signal.price !== undefined
        ? ` @ ${formatCurrency(signal.price, signal.market)}`
        : "";

    if (store.pushEnabled && !suppressedByMute) {
      await push.sendLocalNotification({
        title: `${signal.side} · ${signal.symbol} (${signal.market})${priceLabel}`,
        body: `${signal.strategyName}: ${signal.note}`,
        side: signal.side,
        tag: `signal-${signal.id}`,
        url: "/?tab=feed",
      });
    }

    store.showToast(
      signal.side === "BUY" ? "emerald" : "rose",
      `${signal.side} ${signal.symbol}${priceLabel}`,
      suppressedByMute
        ? "Recorded in feed (push suppressed by subscriber mute)."
        : cooldownWarning || `${signal.strategyName} · Broadcasted live.`,
    );
  };

  const handleEnableNotifications = async () => {
    const result = await push.requestAndSubscribe();
    if (result.subscription) {
      await store.savePushState(result.subscription, true);
      store.showToast("emerald", "Notifications enabled", result.note);
    } else {
      store.showToast("amber", "Notifications not enabled", result.note);
    }
  };

  const handleDisableNotifications = async () => {
    await store.savePushState(store.pushSubscription, false);
    store.showToast(
      "slate",
      "Push alerts paused",
      "Saved disabled state to /api/push/subscribe.",
    );
  };

  const handleSendTestAlert = async () => {
    const delivery = await push.sendLocalNotification({
      title: "BUY · RELIANCE (NSE) @ ₹2,842.50",
      body: "Signal Desk test alert — Core Dip 5% Pullback triggered.",
      side: "BUY",
      tag: `signal-test-${Date.now()}`,
      url: "/?tab=feed",
    });

    if (delivery.deliveredVia === "service_worker") {
      store.showToast(
        "emerald",
        "Test alert sent via Service Worker",
        "Check your device notification shade.",
      );
    } else if (delivery.deliveredVia === "window_api") {
      store.showToast(
        "emerald",
        "Test alert sent via Browser Notification",
        "Delivered using Notification API.",
      );
    } else {
      store.showToast(
        "amber",
        "Test alert (in-app fallback)",
        "Enable browser notifications first to test native OS/SW alerts.",
      );
    }
  };

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onQuickDispatch={() => openDispatch()}
        triggeredCount={triggeredCount}
        pushEnabled={store.pushEnabled}
        mutedTotal={mutedTotal}
      >
        {activeTab === "feed" && (
          <SignalFeedView
            signals={store.signals}
            scripts={store.scripts}
            strategies={store.strategies}
            mutes={store.mutes}
            onOpenDispatch={() => openDispatch()}
            onToggleMuteScript={store.toggleMuteScript}
            onToggleMuteStrategy={store.toggleMuteStrategy}
          />
        )}

        {activeTab === "scripts" && (
          <ScriptsView
            scripts={store.scripts}
            strategies={store.strategies}
            bindings={store.bindings}
            onCreateScript={store.createScript}
            onUpdateScript={store.updateScript}
            onDeleteScript={store.deleteScript}
            onAttachStrategies={store.attachStrategies}
            onUpdateBinding={store.updateBinding}
            onDetachBinding={store.detachBinding}
            onQuickSimulate={(scriptId, strategyId) =>
              openDispatch(scriptId, strategyId)
            }
          />
        )}

        {activeTab === "strategies" && (
          <StrategiesView
            strategies={store.strategies}
            bindings={store.bindings}
            onCreateStrategy={store.createStrategy}
            onUpdateStrategy={store.updateStrategy}
          />
        )}

        {activeTab === "alerts" && (
          <AlertsSetupView
            push={push}
            pushEnabled={store.pushEnabled}
            pushSubscription={store.pushSubscription}
            mutes={store.mutes}
            auditLog={store.auditLog}
            onEnableNotifications={handleEnableNotifications}
            onDisableNotifications={handleDisableNotifications}
            onSendTestAlert={handleSendTestAlert}
            onClearAuditLog={store.clearAuditLog}
            onResetDemoData={store.resetDemoData}
          />
        )}
      </AppShell>

      <DispatchSignalSheet
        open={dispatchSheetOpen}
        scripts={store.scripts}
        strategies={store.strategies}
        bindings={store.bindings}
        initialScriptId={dispatchPreset.scriptId}
        initialStrategyId={dispatchPreset.strategyId}
        onClose={() => setDispatchSheetOpen(false)}
        onDispatch={handleDispatchSignal}
      />

      <ToastBanner toast={store.toast} onDismiss={store.dismissToast} />
    </>
  );
}

export default App;

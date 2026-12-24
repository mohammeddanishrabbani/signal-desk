import { useCallback, useEffect, useState } from "react";
import { signalDeskApi } from "../api/client.ts";
import { createSeedState } from "../data/seed.ts";
import type {
  ApiAuditEntry,
  CreateBindingInput,
  CreateScriptInput,
  CreateStrategyInput,
  DispatchSignalInput,
  DispatchSignalResponse,
  PushSubscriptionPayload,
  Script,
  ScriptBinding,
  SignalEvent,
  Strategy,
  SubscriberMutes,
  UpdateBindingInput,
  UpdateScriptInput,
  UpdateStrategyInput,
} from "../types/domain.ts";

export interface ToastNotice {
  id: string;
  tone: "emerald" | "rose" | "amber" | "slate";
  title: string;
  body?: string;
}

export function useSignalDeskStore() {
  const [hydrated, setHydrated] = useState(false);
  const [strategies, setStrategies] = useState<Strategy[]>(
    () => createSeedState().strategies,
  );
  const [scripts, setScripts] = useState<Script[]>(
    () => createSeedState().scripts,
  );
  const [bindings, setBindings] = useState<ScriptBinding[]>(
    () => createSeedState().bindings,
  );
  const [signals, setSignals] = useState<SignalEvent[]>(
    () => createSeedState().signals,
  );
  const [mutes, setMutes] = useState<SubscriberMutes>({
    mutedScriptIds: [],
    mutedStrategyIds: [],
  });
  const [pushSubscription, setPushSubscription] =
    useState<PushSubscriptionPayload | null>(null);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [auditLog, setAuditLog] = useState<ApiAuditEntry[]>([]);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const showToast = useCallback(
    (tone: ToastNotice["tone"], title: string, body?: string) => {
      const id = `toast-${Date.now()}`;
      setToast({ id, tone, title, body });
    },
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const refreshAudit = useCallback(() => {
    setAuditLog(signalDeskApi.getAuditLog());
  }, []);

  const hydrate = useCallback(async () => {
    const snap = await signalDeskApi.getSnapshot();
    setStrategies(snap.strategies);
    setScripts(snap.scripts);
    setBindings(snap.bindings);
    setSignals(snap.signals);
    setMutes(snap.mutes);
    setPushSubscription(snap.pushSubscription);
    setPushEnabled(snap.pushEnabled);
    setHydrated(true);
    refreshAudit();
  }, [refreshAudit]);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // --- Strategies ---
  const createStrategy = useCallback(
    async (input: CreateStrategyInput) => {
      const created = await signalDeskApi.createStrategy(input);
      setStrategies((prev) => [created, ...prev]);
      refreshAudit();
      showToast(
        "emerald",
        "Strategy created",
        `${created.name} is ready to bind.`,
      );
      return created;
    },
    [refreshAudit, showToast],
  );

  const updateStrategy = useCallback(
    async (input: UpdateStrategyInput) => {
      const updated = await signalDeskApi.updateStrategy(input);
      setStrategies((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      refreshAudit();
      if (input.archived !== undefined) {
        showToast(
          "slate",
          input.archived ? "Strategy archived" : "Strategy restored",
          updated.name,
        );
      } else {
        showToast("emerald", "Strategy updated", updated.name);
      }
      return updated;
    },
    [refreshAudit, showToast],
  );

  // --- Scripts ---
  const createScript = useCallback(
    async (input: CreateScriptInput) => {
      const created = await signalDeskApi.createScript(input);
      setScripts((prev) => [created, ...prev]);
      refreshAudit();
      showToast(
        "emerald",
        `${created.symbol} added`,
        `${created.market} watchlist updated.`,
      );
      return created;
    },
    [refreshAudit, showToast],
  );

  const updateScript = useCallback(
    async (input: UpdateScriptInput) => {
      const updated = await signalDeskApi.updateScript(input);
      setScripts((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      refreshAudit();
      showToast("emerald", `${updated.symbol} updated`);
      return updated;
    },
    [refreshAudit, showToast],
  );

  const deleteScript = useCallback(
    async (id: string) => {
      const target = scripts.find((s) => s.id === id);
      await signalDeskApi.deleteScript(id);
      setScripts((prev) => prev.filter((item) => item.id !== id));
      setBindings((prev) => prev.filter((b) => b.scriptId !== id));
      setMutes((prev) => ({
        ...prev,
        mutedScriptIds: prev.mutedScriptIds.filter((mid) => mid !== id),
      }));
      refreshAudit();
      showToast("slate", "Script removed", target?.symbol);
    },
    [refreshAudit, scripts, showToast],
  );

  // --- Bindings ---
  const attachStrategies = useCallback(
    async (scriptId: string, strategyIds: string[]) => {
      const created: ScriptBinding[] = [];
      for (const strategyId of strategyIds) {
        const input: CreateBindingInput = { scriptId, strategyId };
        const binding = await signalDeskApi.createBinding(input);
        created.push(binding);
      }
      setBindings((prev) => {
        const existingIds = new Set(prev.map((b) => b.id));
        const additions = created.filter((b) => !existingIds.has(b.id));
        return [...additions, ...prev];
      });
      refreshAudit();
      const script = scripts.find((s) => s.id === scriptId);
      showToast(
        "emerald",
        `Attached ${created.length} ${created.length === 1 ? "strategy" : "strategies"}`,
        script ? `${script.symbol} is now armed.` : undefined,
      );
      return created;
    },
    [refreshAudit, scripts, showToast],
  );

  const updateBinding = useCallback(
    async (input: UpdateBindingInput) => {
      const updated = await signalDeskApi.updateBinding(input);
      setBindings((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      refreshAudit();
      if (input.resetTrigger) {
        showToast(
          "emerald",
          "Binding re-armed",
          "Cooldown cleared and status set to Active.",
        );
      }
      return updated;
    },
    [refreshAudit, showToast],
  );

  const detachBinding = useCallback(
    async (bindingId: string) => {
      await signalDeskApi.deleteBinding(bindingId);
      setBindings((prev) => prev.filter((b) => b.id !== bindingId));
      refreshAudit();
      showToast("slate", "Strategy detached");
    },
    [refreshAudit, showToast],
  );

  // --- Signals ---
  const dispatchSignal = useCallback(
    async (input: DispatchSignalInput): Promise<DispatchSignalResponse> => {
      const res = await signalDeskApi.dispatchSignal(input);
      setSignals((prev) => [res.signal, ...prev]);
      if (res.updatedBinding) {
        setBindings((prev) =>
          prev.map((b) =>
            b.id === res.updatedBinding?.id ? res.updatedBinding : b,
          ),
        );
      }
      if (res.signal.price !== undefined) {
        setScripts((prev) =>
          prev.map((s) =>
            s.id === res.signal.scriptId
              ? { ...s, referencePrice: res.signal.price }
              : s,
          ),
        );
      }
      refreshAudit();
      return res;
    },
    [refreshAudit],
  );

  // --- Subscriber Mutes & Push Subscription ---
  const persistPushAndMutes = useCallback(
    async (
      nextMutes: SubscriberMutes,
      nextSubscription: PushSubscriptionPayload | null,
      nextEnabled: boolean,
    ) => {
      setMutes(nextMutes);
      setPushSubscription(nextSubscription);
      setPushEnabled(nextEnabled);
      await signalDeskApi.subscribePush({
        subscription: nextSubscription,
        mutes: nextMutes,
        enabled: nextEnabled,
      });
      refreshAudit();
    },
    [refreshAudit],
  );

  const toggleMuteScript = useCallback(
    async (scriptId: string) => {
      const isMuted = mutes.mutedScriptIds.includes(scriptId);
      const nextMutes: SubscriberMutes = {
        ...mutes,
        mutedScriptIds: isMuted
          ? mutes.mutedScriptIds.filter((id) => id !== scriptId)
          : [...mutes.mutedScriptIds, scriptId],
      };
      await persistPushAndMutes(nextMutes, pushSubscription, pushEnabled);
      const script = scripts.find((s) => s.id === scriptId);
      showToast(
        isMuted ? "emerald" : "amber",
        isMuted
          ? `Unmuted ${script?.symbol ?? "script"}`
          : `Muted ${script?.symbol ?? "script"}`,
        isMuted
          ? "Alerts resumed for this symbol."
          : "Alerts suppressed in Subscriber view.",
      );
    },
    [
      mutes,
      persistPushAndMutes,
      pushEnabled,
      pushSubscription,
      scripts,
      showToast,
    ],
  );

  const toggleMuteStrategy = useCallback(
    async (strategyId: string) => {
      const isMuted = mutes.mutedStrategyIds.includes(strategyId);
      const nextMutes: SubscriberMutes = {
        ...mutes,
        mutedStrategyIds: isMuted
          ? mutes.mutedStrategyIds.filter((id) => id !== strategyId)
          : [...mutes.mutedStrategyIds, strategyId],
      };
      await persistPushAndMutes(nextMutes, pushSubscription, pushEnabled);
      const strategy = strategies.find((s) => s.id === strategyId);
      showToast(
        isMuted ? "emerald" : "amber",
        isMuted ? "Strategy unmuted" : "Strategy muted",
        strategy?.name,
      );
    },
    [
      mutes,
      persistPushAndMutes,
      pushEnabled,
      pushSubscription,
      showToast,
      strategies,
    ],
  );

  const savePushState = useCallback(
    async (subscription: PushSubscriptionPayload | null, enabled: boolean) => {
      await persistPushAndMutes(mutes, subscription, enabled);
    },
    [mutes, persistPushAndMutes],
  );

  const resetDemoData = useCallback(() => {
    const fresh = signalDeskApi.resetDemoData();
    setStrategies(fresh.strategies);
    setScripts(fresh.scripts);
    setBindings(fresh.bindings);
    setSignals(fresh.signals);
    setMutes(fresh.mutes);
    setPushSubscription(fresh.pushSubscription);
    setPushEnabled(fresh.pushEnabled);
    refreshAudit();
    showToast(
      "slate",
      "Demo desk reset",
      "Restored initial scripts, strategies, and timeline.",
    );
  }, [refreshAudit, showToast]);

  return {
    hydrated,
    strategies,
    scripts,
    bindings,
    signals,
    mutes,
    pushSubscription,
    pushEnabled,
    auditLog,
    toast,
    dismissToast: () => setToast(null),
    showToast,
    createStrategy,
    updateStrategy,
    createScript,
    updateScript,
    deleteScript,
    attachStrategies,
    updateBinding,
    detachBinding,
    dispatchSignal,
    toggleMuteScript,
    toggleMuteStrategy,
    savePushState,
    clearAuditLog: () => {
      signalDeskApi.clearAuditLog();
      refreshAudit();
    },
    resetDemoData,
  };
}

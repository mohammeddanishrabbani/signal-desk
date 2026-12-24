import { useState } from "react";
import {
  Bell,
  BellRing,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  Trash2,
} from "lucide-react";
import { formatClockTime } from "../../utils/format.ts";
import type { PushNotificationsController } from "../../hooks/usePushNotifications.ts";
import type {
  ApiAuditEntry,
  PushSubscriptionPayload,
  SubscriberMutes,
} from "../../types/domain.ts";

interface AlertsSetupViewProps {
  push: PushNotificationsController;
  pushEnabled: boolean;
  pushSubscription: PushSubscriptionPayload | null;
  mutes: SubscriberMutes;
  auditLog: ApiAuditEntry[];
  onEnableNotifications: () => Promise<void>;
  onDisableNotifications: () => Promise<void>;
  onSendTestAlert: () => Promise<void>;
  onClearAuditLog: () => void;
  onResetDemoData: () => void;
}

const API_CONTRACTS = [
  {
    method: "GET / POST / PATCH",
    path: "/api/strategies",
    purpose: "List, create, edit, and archive reusable strategies.",
  },
  {
    method: "GET / POST / PATCH / DEL",
    path: "/api/bindings",
    purpose:
      "Attach strategies to scripts and manage active vs. triggered cooldowns.",
  },
  {
    method: "POST",
    path: "/api/signals/dispatch",
    purpose:
      "Broadcast Buy/Sell signal, update binding state, and fan out push alerts.",
  },
  {
    method: "POST",
    path: "/api/push/subscribe",
    purpose:
      "Persist device Web Push subscription keys and subscriber mute rules.",
  },
];

export function AlertsSetupView({
  push,
  pushEnabled,
  pushSubscription,
  mutes,
  auditLog,
  onEnableNotifications,
  onDisableNotifications,
  onSendTestAlert,
  onClearAuditLog,
  onResetDemoData,
}: AlertsSetupViewProps) {
  const [showContracts, setShowContracts] = useState(true);
  const [testing, setTesting] = useState(false);

  const handleTest = async () => {
    setTesting(true);
    try {
      await onSendTestAlert();
    } finally {
      setTesting(false);
    }
  };

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-50">
          PWA &amp; Push Alerts
        </h1>
        <p className="mt-0.5 text-xs text-slate-400">
          Service Worker readiness, notification permissions, test alert
          trigger, and backend API contracts.
        </p>
      </div>

      {/* Primary Enable Notifications & Test Alert Card */}
      <div className="surface-card rounded-2xl p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                pushEnabled
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-white/[0.06] text-slate-300"
              }`}
            >
              {pushEnabled ? (
                <BellRing className="h-5 w-5" />
              ) : (
                <Bell className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                {pushEnabled
                  ? "Notifications Active on This Device"
                  : "Enable Signal Push Alerts"}
              </h2>
              <p className="mt-1 max-w-lg text-xs leading-relaxed text-slate-400">
                Registers{" "}
                <code className="font-tabular text-slate-300">/sw.js</code>,
                requests browser Notification permission, and posts the device
                subscription plus mute preferences to{" "}
                <code className="font-tabular text-slate-300">
                  /api/push/subscribe
                </code>
                .
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {pushEnabled ? (
              <button
                id="disable-notifications-btn"
                type="button"
                onClick={() => void onDisableNotifications()}
                className="rounded-xl border border-white/12 px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.06]"
              >
                Pause Push
              </button>
            ) : (
              <button
                id="enable-notifications-btn"
                type="button"
                disabled={push.isBusy}
                onClick={() => void onEnableNotifications()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-50"
              >
                <BellRing className="h-3.5 w-3.5" />
                {push.isBusy ? "Enabling..." : "Enable Notifications"}
              </button>
            )}

            <button
              id="send-test-alert-btn"
              type="button"
              disabled={testing}
              onClick={() => void handleTest()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-white/[0.1] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5 text-emerald-400" />
              {testing ? "Sending..." : "Send Test Alert"}
            </button>
          </div>
        </div>

        {/* Readiness Status Grid */}
        <div className="mt-5 grid grid-cols-1 gap-2.5 border-t border-white/[0.07] pt-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/[0.06] bg-[#0B0F15] p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <Smartphone className="h-3.5 w-3.5 text-slate-500" />
              Service Worker
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-100">
              <span
                className={`h-2 w-2 rounded-full ${
                  push.swStatus === "registered"
                    ? "bg-emerald-400"
                    : push.swStatus === "error"
                      ? "bg-rose-400"
                      : "bg-amber-400"
                }`}
              />
              <span className="capitalize">{push.swStatus}</span>
            </div>
            <p className="font-tabular mt-1 truncate text-[10px] text-slate-500">
              {push.swError || "/sw.js · manifest.json"}
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-[#0B0F15] p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-slate-500" />
              Browser Permission
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-100">
              <span
                className={`h-2 w-2 rounded-full ${
                  push.permission === "granted"
                    ? "bg-emerald-400"
                    : push.permission === "denied"
                      ? "bg-rose-400"
                      : "bg-slate-500"
                }`}
              />
              <span className="capitalize">{push.permission}</span>
            </div>
            <p className="mt-1 text-[10px] text-slate-500">
              {push.permission === "denied"
                ? "Allow notifications in browser settings."
                : "Falls back to in-app banner if blocked."}
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-[#0B0F15] p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-slate-500" />
              Subscription &amp; Mutes
            </div>
            <div className="mt-1.5 text-xs font-semibold text-slate-100">
              {pushSubscription
                ? pushSubscription.mode === "web_push"
                  ? "Web Push Active"
                  : "Stub Subscription Saved"
                : "Not Subscribed"}
            </div>
            <p className="font-tabular mt-1 text-[10px] text-slate-500">
              {mutes.mutedScriptIds.length} script ·{" "}
              {mutes.mutedStrategyIds.length} strategy muted
            </p>
          </div>
        </div>

        {pushSubscription && (
          <div className="mt-3 rounded-xl border border-white/[0.06] bg-[#0A0E14] p-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Active Subscription Endpoint
            </div>
            <div className="font-tabular mt-1 truncate text-[11px] text-slate-300">
              {pushSubscription.endpoint}
            </div>
          </div>
        )}
      </div>

      {/* API Contract Stubs & Live Audit Inspector */}
      <div className="surface-card rounded-2xl p-5">
        <button
          type="button"
          onClick={() => setShowContracts((prev) => !prev)}
          className="flex w-full items-center justify-between text-left"
        >
          <div className="flex items-center gap-2.5">
            <Code2 className="h-4 w-4 text-emerald-400" />
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                API Contract Stubs &amp; Request Log
              </h2>
              <p className="text-[11px] text-slate-400">
                Local offline adapter matching production REST routes (switch
                via{" "}
                <code className="font-tabular text-slate-300">
                  VITE_API_MODE=live
                </code>
                ).
              </p>
            </div>
          </div>
          {showContracts ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {showContracts && (
          <div className="mt-4 space-y-4 border-t border-white/[0.07] pt-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {API_CONTRACTS.map((item) => (
                <div
                  key={item.path}
                  className="rounded-xl border border-white/[0.06] bg-[#0B0F15] p-3"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-tabular rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                      {item.method}
                    </span>
                    <code className="font-tabular text-xs font-semibold text-slate-100">
                      {item.path}
                    </code>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    {item.purpose}
                  </p>
                </div>
              ))}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">
                  Recent Stub Calls ({auditLog.length})
                </span>
                <div className="flex items-center gap-2">
                  {auditLog.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearAuditLog}
                      className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200"
                    >
                      <Trash2 className="h-3 w-3" />
                      Clear log
                    </button>
                  )}
                  <button
                    id="reset-demo-data-btn"
                    type="button"
                    onClick={onResetDemoData}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-white/[0.06]"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Reset Demo Data
                  </button>
                </div>
              </div>

              {auditLog.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 bg-[#0B0F15] p-4 text-center text-xs text-slate-500">
                  Interact with strategies, bindings, dispatch, or push
                  subscribe to inspect live REST payloads here.
                </div>
              ) : (
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {auditLog.map((entry) => (
                    <details
                      key={entry.id}
                      className="rounded-xl border border-white/[0.07] bg-[#0B0F15] px-3 py-2 text-xs"
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
                        <div className="flex items-center gap-2 truncate">
                          <span
                            className={`font-tabular rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              entry.status >= 400
                                ? "bg-rose-500/20 text-rose-300"
                                : "bg-emerald-500/15 text-emerald-300"
                            }`}
                          >
                            {entry.method} {entry.status}
                          </span>
                          <code className="font-tabular truncate text-slate-200">
                            {entry.endpoint}
                          </code>
                        </div>
                        <span className="font-tabular shrink-0 text-[10px] text-slate-500">
                          {formatClockTime(entry.timestamp)}
                        </span>
                      </summary>
                      <div className="mt-2 space-y-2 border-t border-white/[0.06] pt-2">
                        {entry.requestBody !== undefined && (
                          <div>
                            <div className="text-[10px] uppercase tracking-wider text-slate-500">
                              Request
                            </div>
                            <pre className="font-tabular mt-1 overflow-x-auto rounded-lg bg-[#080B0F] p-2 text-[10px] text-slate-300">
                              {JSON.stringify(entry.requestBody, null, 2)}
                            </pre>
                          </div>
                        )}
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-slate-500">
                            Response
                          </div>
                          <pre className="font-tabular mt-1 overflow-x-auto rounded-lg bg-[#080B0F] p-2 text-[10px] text-emerald-200/90">
                            {JSON.stringify(entry.responsePreview, null, 2)}
                          </pre>
                        </div>
                      </div>
                    </details>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

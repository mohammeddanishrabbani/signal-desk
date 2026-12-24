import { useCallback, useEffect, useState } from "react";
import type { PushSubscriptionPayload } from "../types/domain.ts";

export type SwStatus = "unsupported" | "registering" | "registered" | "error";
export type NotificationPermissionState =
  NotificationPermission | "unsupported";

const DEFAULT_VAPID_STUB_KEY =
  "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U";

function base64UrlToUint8Array(base64Url: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const output = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

function arrayBufferToBase64(buffer: ArrayBuffer | null): string {
  if (!buffer) return "";
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

function buildSimulatedSubscription(): PushSubscriptionPayload {
  const randomSuffix = Math.random().toString(36).slice(2, 12);
  return {
    endpoint: `https://push.signal-desk.stub/v1/subscriptions/${randomSuffix}`,
    expirationTime: null,
    keys: {
      p256dh: `stub_p256dh_${randomSuffix}_key`,
      auth: `stub_auth_${randomSuffix}`,
    },
    userAgent:
      typeof navigator !== "undefined" ? navigator.userAgent : "unknown",
    mode: "simulated_stub",
    vapidPublicKeyStub: DEFAULT_VAPID_STUB_KEY,
    subscribedAt: new Date().toISOString(),
  };
}

export interface LocalNotificationPayload {
  title: string;
  body: string;
  side?: "BUY" | "SELL";
  tag?: string;
  url?: string;
}

export interface PushNotificationsController {
  swStatus: SwStatus;
  swError: string | null;
  permission: NotificationPermissionState;
  isBusy: boolean;
  requestAndSubscribe: () => Promise<{
    permission: NotificationPermissionState;
    subscription: PushSubscriptionPayload | null;
    note: string;
  }>;
  sendLocalNotification: (payload: LocalNotificationPayload) => Promise<{
    deliveredVia: "service_worker" | "window_api" | "in_app_fallback";
  }>;
}

export function usePushNotifications(): PushNotificationsController {
  const [swStatus, setSwStatus] = useState<SwStatus>(() =>
    typeof navigator !== "undefined" && "serviceWorker" in navigator
      ? "registering"
      : "unsupported",
  );
  const [swError, setSwError] = useState<string | null>(null);
  const [registration, setRegistration] =
    useState<ServiceWorkerRegistration | null>(null);
  const [permission, setPermission] = useState<NotificationPermissionState>(
    () => {
      if (typeof window === "undefined" || !("Notification" in window)) {
        return "unsupported";
      }
      return Notification.permission;
    },
  );
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      setSwStatus("unsupported");
      return;
    }

    let cancelled = false;
    const base = import.meta.env.BASE_URL || "/";
    navigator.serviceWorker
      .register(`${base}sw.js`, { scope: base })
      .then((reg) => {
        if (cancelled) return;
        setRegistration(reg);
        setSwStatus("registered");
        setSwError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setSwStatus("error");
        setSwError(
          err instanceof Error
            ? err.message
            : "Service Worker registration failed",
        );
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const requestAndSubscribe = useCallback(async () => {
    setIsBusy(true);
    try {
      if (typeof window === "undefined" || !("Notification" in window)) {
        setPermission("unsupported");
        return {
          permission: "unsupported" as const,
          subscription: buildSimulatedSubscription(),
          note: "Browser Notification API unavailable; saved simulated push stub to /api/push/subscribe.",
        };
      }

      const nextPermission =
        Notification.permission === "granted"
          ? "granted"
          : await Notification.requestPermission();
      setPermission(nextPermission);

      if (nextPermission !== "granted") {
        return {
          permission: nextPermission,
          subscription: null,
          note:
            nextPermission === "denied"
              ? "Browser notifications are blocked in site settings."
              : "Notification permission request was dismissed.",
        };
      }

      const activeReg =
        registration ??
        ("serviceWorker" in navigator
          ? await navigator.serviceWorker.ready.catch(() => null)
          : null);

      if (activeReg && "pushManager" in activeReg) {
        try {
          const existing = await activeReg.pushManager.getSubscription();
          const sub =
            existing ??
            (await activeReg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: base64UrlToUint8Array(
                DEFAULT_VAPID_STUB_KEY,
              ),
            }));

          const payload: PushSubscriptionPayload = {
            endpoint: sub.endpoint,
            expirationTime: sub.expirationTime,
            keys: {
              p256dh: arrayBufferToBase64(sub.getKey("p256dh")),
              auth: arrayBufferToBase64(sub.getKey("auth")),
            },
            userAgent: navigator.userAgent,
            mode: "web_push",
            vapidPublicKeyStub: DEFAULT_VAPID_STUB_KEY,
            subscribedAt: new Date().toISOString(),
          };
          return {
            permission: nextPermission,
            subscription: payload,
            note: "Web Push subscription registered with Service Worker.",
          };
        } catch {
          // Local HTTP or headless browsers often reject PushManager without a live push service
          return {
            permission: nextPermission,
            subscription: buildSimulatedSubscription(),
            note: "Notifications granted! Stored local PushSubscription stub for backend wiring.",
          };
        }
      }

      return {
        permission: nextPermission,
        subscription: buildSimulatedSubscription(),
        note: "Notifications granted! Stored local PushSubscription stub.",
      };
    } finally {
      setIsBusy(false);
    }
  }, [registration]);

  const sendLocalNotification = useCallback(
    async (payload: LocalNotificationPayload) => {
      const canNotify =
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted";

      if (!canNotify) {
        return { deliveredVia: "in_app_fallback" as const };
      }

      const base = import.meta.env.BASE_URL || "/";
      const iconUrl = `${base}icons/icon-192.svg`;
      const activeReg =
        registration ??
        ("serviceWorker" in navigator
          ? await navigator.serviceWorker
              .getRegistration(base)
              .catch(() => null)
          : null);

      if (activeReg?.active) {
        activeReg.active.postMessage({
          type: "SIGNAL_DESK_LOCAL_NOTIFY",
          payload,
        });
        return { deliveredVia: "service_worker" as const };
      }

      if (activeReg && "showNotification" in activeReg) {
        await activeReg.showNotification(payload.title, {
          body: payload.body,
          icon: iconUrl,
          tag: payload.tag || `signal-${Date.now()}`,
        });
        return { deliveredVia: "service_worker" as const };
      }

      try {
        new Notification(payload.title, {
          body: payload.body,
          icon: iconUrl,
          tag: payload.tag || `signal-${Date.now()}`,
        });
        return { deliveredVia: "window_api" as const };
      } catch {
        return { deliveredVia: "in_app_fallback" as const };
      }
    },
    [registration],
  );

  return {
    swStatus,
    swError,
    permission,
    isBusy,
    requestAndSubscribe,
    sendLocalNotification,
  };
}

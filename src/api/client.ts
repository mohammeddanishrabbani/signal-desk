import {
  clearStubAuditLog,
  getStubAuditLog,
  resetStubDatabase,
  stubCreateBinding,
  stubCreateScript,
  stubCreateStrategy,
  stubDeleteBinding,
  stubDeleteScript,
  stubDispatchSignal,
  stubGetSnapshot,
  stubListBindings,
  stubListScripts,
  stubListSignals,
  stubListStrategies,
  stubSavePushSubscription,
  stubUpdateBinding,
  stubUpdateScript,
  stubUpdateStrategy,
} from "./stubs.ts";
import type {
  ApiAuditEntry,
  CreateBindingInput,
  CreateScriptInput,
  CreateStrategyInput,
  DispatchSignalInput,
  DispatchSignalResponse,
  PushSubscribeRequest,
  PushSubscribeResponse,
  Script,
  ScriptBinding,
  SignalDeskStateSnapshot,
  SignalEvent,
  Strategy,
  UpdateBindingInput,
  UpdateScriptInput,
  UpdateStrategyInput,
} from "../types/domain.ts";

/**
 * Signal Desk API Client.
 *
 * Defaults to local contract stubs so the PWA runs offline-first with realistic
 * persistence. Set `VITE_API_MODE=live` and `VITE_API_BASE_URL` to target a
 * live backend implementing the exact same REST routes:
 *  - GET/POST/PATCH      /api/strategies
 *  - GET/POST/PATCH/DEL  /api/scripts
 *  - GET/POST/PATCH/DEL  /api/bindings
 *  - GET                 /api/signals
 *  - POST                /api/signals/dispatch
 *  - POST                /api/push/subscribe
 */
const API_MODE: "stub" | "live" =
  typeof import.meta !== "undefined" &&
  (import.meta as { env?: Record<string, string | undefined> }).env
    ?.VITE_API_MODE === "live"
    ? "live"
    : "stub";

const API_BASE_URL =
  (typeof import.meta !== "undefined" &&
    (import.meta as { env?: Record<string, string | undefined> }).env
      ?.VITE_API_BASE_URL) ||
  "";

async function httpJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed (${response.status})`);
  }
  return (await response.json()) as T;
}

export const signalDeskApi = {
  mode: API_MODE,

  // Hydration helper
  async getSnapshot(): Promise<SignalDeskStateSnapshot> {
    if (API_MODE === "stub") return stubGetSnapshot();
    const [strategies, scripts, bindings, signals] = await Promise.all([
      httpJson<Strategy[]>("/api/strategies"),
      httpJson<Script[]>("/api/scripts"),
      httpJson<ScriptBinding[]>("/api/bindings"),
      httpJson<SignalEvent[]>("/api/signals"),
    ]);
    return {
      strategies,
      scripts,
      bindings,
      signals,
      mutes: { mutedScriptIds: [], mutedStrategyIds: [] },
      pushSubscription: null,
      pushEnabled: false,
    };
  },

  // /api/strategies
  async listStrategies(): Promise<Strategy[]> {
    if (API_MODE === "stub") return stubListStrategies();
    return httpJson<Strategy[]>("/api/strategies");
  },
  async createStrategy(input: CreateStrategyInput): Promise<Strategy> {
    if (API_MODE === "stub") return stubCreateStrategy(input);
    return httpJson<Strategy>("/api/strategies", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  async updateStrategy(input: UpdateStrategyInput): Promise<Strategy> {
    if (API_MODE === "stub") return stubUpdateStrategy(input);
    return httpJson<Strategy>(`/api/strategies/${input.id}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },

  // /api/scripts
  async listScripts(): Promise<Script[]> {
    if (API_MODE === "stub") return stubListScripts();
    return httpJson<Script[]>("/api/scripts");
  },
  async createScript(input: CreateScriptInput): Promise<Script> {
    if (API_MODE === "stub") return stubCreateScript(input);
    return httpJson<Script>("/api/scripts", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  async updateScript(input: UpdateScriptInput): Promise<Script> {
    if (API_MODE === "stub") return stubUpdateScript(input);
    return httpJson<Script>(`/api/scripts/${input.id}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },
  async deleteScript(id: string): Promise<{ deletedId: string }> {
    if (API_MODE === "stub") return stubDeleteScript(id);
    return httpJson<{ deletedId: string }>(`/api/scripts/${id}`, {
      method: "DELETE",
    });
  },

  // /api/bindings
  async listBindings(): Promise<ScriptBinding[]> {
    if (API_MODE === "stub") return stubListBindings();
    return httpJson<ScriptBinding[]>("/api/bindings");
  },
  async createBinding(input: CreateBindingInput): Promise<ScriptBinding> {
    if (API_MODE === "stub") return stubCreateBinding(input);
    return httpJson<ScriptBinding>("/api/bindings", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  async updateBinding(input: UpdateBindingInput): Promise<ScriptBinding> {
    if (API_MODE === "stub") return stubUpdateBinding(input);
    return httpJson<ScriptBinding>(`/api/bindings/${input.id}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },
  async deleteBinding(id: string): Promise<{ deletedId: string }> {
    if (API_MODE === "stub") return stubDeleteBinding(id);
    return httpJson<{ deletedId: string }>(`/api/bindings/${id}`, {
      method: "DELETE",
    });
  },

  // /api/signals & /api/signals/dispatch
  async listSignals(): Promise<SignalEvent[]> {
    if (API_MODE === "stub") return stubListSignals();
    return httpJson<SignalEvent[]>("/api/signals");
  },
  async dispatchSignal(
    input: DispatchSignalInput,
  ): Promise<DispatchSignalResponse> {
    if (API_MODE === "stub") return stubDispatchSignal(input);
    return httpJson<DispatchSignalResponse>("/api/signals/dispatch", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  // /api/push/subscribe
  async subscribePush(
    input: PushSubscribeRequest,
  ): Promise<PushSubscribeResponse> {
    if (API_MODE === "stub") return stubSavePushSubscription(input);
    return httpJson<PushSubscribeResponse>("/api/push/subscribe", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  // Dev / Inspector utilities
  getAuditLog(): ApiAuditEntry[] {
    return getStubAuditLog();
  },
  clearAuditLog(): void {
    clearStubAuditLog();
  },
  resetDemoData(): SignalDeskStateSnapshot {
    return resetStubDatabase();
  },
};

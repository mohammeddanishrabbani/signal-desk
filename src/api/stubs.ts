import { createSeedState } from "../data/seed.ts";
import {
  getCooldownRemainingMs,
  summarizeStrategyRule,
} from "../utils/format.ts";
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

const STORAGE_KEY = "signal_desk_state_v1";
const AUDIT_LIMIT = 30;

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const memoryStorage = new Map<string, string>();

function getStorage(): StorageLike {
  if (typeof globalThis !== "undefined" && "localStorage" in globalThis) {
    try {
      const ls = globalThis.localStorage;
      if (ls) return ls;
    } catch {
      // Fallback to in-memory storage in restricted contexts
    }
  }
  return {
    getItem: (key) => memoryStorage.get(key) ?? null,
    setItem: (key, value) => {
      memoryStorage.set(key, value);
    },
    removeItem: (key) => {
      memoryStorage.delete(key);
    },
  };
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

let auditLog: ApiAuditEntry[] = [];

function recordAudit(
  method: ApiAuditEntry["method"],
  endpoint: string,
  status: number,
  requestBody: unknown,
  responsePreview: unknown,
): void {
  const entry: ApiAuditEntry = {
    id: generateId("api"),
    method,
    endpoint,
    status,
    timestamp: new Date().toISOString(),
    requestBody: requestBody !== undefined ? clone(requestBody) : undefined,
    responsePreview: clone(responsePreview),
  };
  auditLog = [entry, ...auditLog].slice(0, AUDIT_LIMIT);
}

export function getStubAuditLog(): ApiAuditEntry[] {
  return clone(auditLog);
}

export function clearStubAuditLog(): void {
  auditLog = [];
}

function loadState(): SignalDeskStateSnapshot {
  const storage = getStorage();
  const raw = storage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as SignalDeskStateSnapshot;
      if (
        Array.isArray(parsed.strategies) &&
        Array.isArray(parsed.scripts) &&
        Array.isArray(parsed.bindings) &&
        Array.isArray(parsed.signals)
      ) {
        return {
          ...parsed,
          mutes: parsed.mutes ?? { mutedScriptIds: [], mutedStrategyIds: [] },
          pushSubscription: parsed.pushSubscription ?? null,
          pushEnabled: Boolean(parsed.pushEnabled),
        };
      }
    } catch {
      // Corrupt payload; re-seed below
    }
  }
  const seeded = createSeedState();
  storage.setItem(STORAGE_KEY, JSON.stringify(seeded));
  return seeded;
}

function saveState(state: SignalDeskStateSnapshot): void {
  getStorage().setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetStubDatabase(): SignalDeskStateSnapshot {
  const seeded = createSeedState();
  saveState(seeded);
  recordAudit("POST", "/api/dev/reset", 200, undefined, {
    strategies: seeded.strategies.length,
    scripts: seeded.scripts.length,
    bindings: seeded.bindings.length,
    signals: seeded.signals.length,
  });
  return clone(seeded);
}

// --- /api/strategies ---

export async function stubListStrategies(): Promise<Strategy[]> {
  const state = loadState();
  const result = clone(state.strategies);
  recordAudit("GET", "/api/strategies", 200, undefined, {
    count: result.length,
  });
  return result;
}

export async function stubCreateStrategy(
  input: CreateStrategyInput,
): Promise<Strategy> {
  const state = loadState();
  const now = new Date().toISOString();
  const strategy: Strategy = {
    id: generateId("strat"),
    name: input.name.trim(),
    description: input.description.trim(),
    type: input.type,
    sideBias: input.sideBias,
    cooldownMinutes: Math.max(0, Math.round(input.cooldownMinutes)),
    archived: false,
    priceDrawdown:
      input.type === "price_drawdown" ? input.priceDrawdown : undefined,
    indicatorThreshold:
      input.type === "indicator_threshold"
        ? input.indicatorThreshold
        : undefined,
    webhookManual:
      input.type === "webhook_manual" ? input.webhookManual : undefined,
    createdAt: now,
    updatedAt: now,
  };
  state.strategies = [strategy, ...state.strategies];
  saveState(state);
  recordAudit("POST", "/api/strategies", 201, input, strategy);
  return clone(strategy);
}

export async function stubUpdateStrategy(
  input: UpdateStrategyInput,
): Promise<Strategy> {
  const state = loadState();
  const idx = state.strategies.findIndex((s) => s.id === input.id);
  if (idx === -1) {
    recordAudit("PATCH", `/api/strategies/${input.id}`, 404, input, {
      error: "Strategy not found",
    });
    throw new Error(`Strategy ${input.id} not found`);
  }
  const existing = state.strategies[idx];
  const nextType = input.type ?? existing.type;
  const updated: Strategy = {
    ...existing,
    ...input,
    name: input.name !== undefined ? input.name.trim() : existing.name,
    description:
      input.description !== undefined
        ? input.description.trim()
        : existing.description,
    cooldownMinutes:
      input.cooldownMinutes !== undefined
        ? Math.max(0, Math.round(input.cooldownMinutes))
        : existing.cooldownMinutes,
    type: nextType,
    priceDrawdown:
      nextType === "price_drawdown"
        ? (input.priceDrawdown ?? existing.priceDrawdown)
        : undefined,
    indicatorThreshold:
      nextType === "indicator_threshold"
        ? (input.indicatorThreshold ?? existing.indicatorThreshold)
        : undefined,
    webhookManual:
      nextType === "webhook_manual"
        ? (input.webhookManual ?? existing.webhookManual)
        : undefined,
    updatedAt: new Date().toISOString(),
  };
  state.strategies[idx] = updated;
  saveState(state);
  recordAudit("PATCH", `/api/strategies/${input.id}`, 200, input, updated);
  return clone(updated);
}

// --- /api/scripts ---

export async function stubListScripts(): Promise<Script[]> {
  const state = loadState();
  return clone(state.scripts);
}

export async function stubCreateScript(
  input: CreateScriptInput,
): Promise<Script> {
  const state = loadState();
  const now = new Date().toISOString();
  const normalizedSymbol = input.symbol.trim().toUpperCase();
  const script: Script = {
    id: generateId("scr"),
    symbol: normalizedSymbol,
    name: input.name?.trim() || undefined,
    market: input.market,
    referencePrice: input.referencePrice,
    notes: input.notes.trim(),
    createdAt: now,
    updatedAt: now,
  };
  state.scripts = [script, ...state.scripts];
  saveState(state);
  recordAudit("POST", "/api/scripts", 201, input, script);
  return clone(script);
}

export async function stubUpdateScript(
  input: UpdateScriptInput,
): Promise<Script> {
  const state = loadState();
  const idx = state.scripts.findIndex((s) => s.id === input.id);
  if (idx === -1) {
    throw new Error(`Script ${input.id} not found`);
  }
  const existing = state.scripts[idx];
  const updated: Script = {
    ...existing,
    ...input,
    symbol:
      input.symbol !== undefined
        ? input.symbol.trim().toUpperCase()
        : existing.symbol,
    name:
      input.name !== undefined ? input.name.trim() || undefined : existing.name,
    notes: input.notes !== undefined ? input.notes.trim() : existing.notes,
    updatedAt: new Date().toISOString(),
  };
  state.scripts[idx] = updated;
  saveState(state);
  recordAudit("PATCH", `/api/scripts/${input.id}`, 200, input, updated);
  return clone(updated);
}

export async function stubDeleteScript(
  id: string,
): Promise<{ deletedId: string }> {
  const state = loadState();
  state.scripts = state.scripts.filter((s) => s.id !== id);
  state.bindings = state.bindings.filter((b) => b.scriptId !== id);
  state.mutes.mutedScriptIds = state.mutes.mutedScriptIds.filter(
    (mid) => mid !== id,
  );
  saveState(state);
  const res = { deletedId: id };
  recordAudit("DELETE", `/api/scripts/${id}`, 200, undefined, res);
  return res;
}

// --- /api/bindings ---

export async function stubListBindings(): Promise<ScriptBinding[]> {
  const state = loadState();
  const result = clone(state.bindings);
  recordAudit("GET", "/api/bindings", 200, undefined, { count: result.length });
  return result;
}

export async function stubCreateBinding(
  input: CreateBindingInput,
): Promise<ScriptBinding> {
  const state = loadState();
  const duplicate = state.bindings.find(
    (b) => b.scriptId === input.scriptId && b.strategyId === input.strategyId,
  );
  if (duplicate) {
    recordAudit("POST", "/api/bindings", 200, input, duplicate);
    return clone(duplicate);
  }
  const binding: ScriptBinding = {
    id: generateId("bind"),
    scriptId: input.scriptId,
    strategyId: input.strategyId,
    state: "active",
    customNote: input.customNote?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };
  state.bindings = [binding, ...state.bindings];
  saveState(state);
  recordAudit("POST", "/api/bindings", 201, input, binding);
  return clone(binding);
}

export async function stubUpdateBinding(
  input: UpdateBindingInput,
): Promise<ScriptBinding> {
  const state = loadState();
  const idx = state.bindings.findIndex((b) => b.id === input.id);
  if (idx === -1) {
    recordAudit("PATCH", `/api/bindings/${input.id}`, 404, input, {
      error: "Binding not found",
    });
    throw new Error(`Binding ${input.id} not found`);
  }
  const existing = state.bindings[idx];
  const updated: ScriptBinding = {
    ...existing,
    state: input.resetTrigger ? "active" : (input.state ?? existing.state),
    cooldownUntil: input.resetTrigger ? undefined : existing.cooldownUntil,
    customNote:
      input.customNote !== undefined ? input.customNote : existing.customNote,
  };
  state.bindings[idx] = updated;
  saveState(state);
  recordAudit("PATCH", `/api/bindings/${input.id}`, 200, input, updated);
  return clone(updated);
}

export async function stubDeleteBinding(
  id: string,
): Promise<{ deletedId: string }> {
  const state = loadState();
  state.bindings = state.bindings.filter((b) => b.id !== id);
  saveState(state);
  const res = { deletedId: id };
  recordAudit("DELETE", `/api/bindings/${id}`, 200, undefined, res);
  return res;
}

// --- /api/signals & /api/signals/dispatch ---

export async function stubListSignals(): Promise<SignalEvent[]> {
  const state = loadState();
  return clone(state.signals);
}

export async function stubDispatchSignal(
  input: DispatchSignalInput,
): Promise<DispatchSignalResponse> {
  const state = loadState();
  const script = state.scripts.find((s) => s.id === input.scriptId);
  const strategy = state.strategies.find((s) => s.id === input.strategyId);

  if (!script) {
    recordAudit("POST", "/api/signals/dispatch", 404, input, {
      error: "Script not found",
    });
    throw new Error("Selected script does not exist");
  }
  if (!strategy) {
    recordAudit("POST", "/api/signals/dispatch", 404, input, {
      error: "Strategy not found",
    });
    throw new Error("Selected strategy does not exist");
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const bindingIdx = state.bindings.findIndex(
    (b) => b.scriptId === script.id && b.strategyId === strategy.id,
  );

  let cooldownWarning: string | undefined;
  let updatedBinding: ScriptBinding | undefined;

  if (bindingIdx !== -1) {
    const existingBinding = state.bindings[bindingIdx];
    const remainingMs = getCooldownRemainingMs(existingBinding, now.getTime());
    if (remainingMs > 0 && !input.overrideCooldown) {
      const minsLeft = Math.ceil(remainingMs / 60_000);
      const errMsg = `Binding is in cooldown for ${minsLeft}m. Enable cooldown override to force dispatch.`;
      recordAudit("POST", "/api/signals/dispatch", 409, input, {
        error: errMsg,
      });
      throw new Error(errMsg);
    }
    if (remainingMs > 0 && input.overrideCooldown) {
      cooldownWarning = "Dispatched with curator cooldown override.";
    }

    const cooldownUntil =
      strategy.cooldownMinutes > 0
        ? new Date(
            now.getTime() + strategy.cooldownMinutes * 60_000,
          ).toISOString()
        : undefined;

    updatedBinding = {
      ...existingBinding,
      state: "triggered",
      lastTriggeredAt: nowIso,
      lastSignalSide: input.side,
      cooldownUntil,
    };
    state.bindings[bindingIdx] = updatedBinding;
  }

  const signal: SignalEvent = {
    id: generateId("sig"),
    scriptId: script.id,
    symbol: script.symbol,
    market: script.market,
    strategyId: strategy.id,
    strategyName: strategy.name,
    strategyType: strategy.type,
    bindingId: updatedBinding?.id,
    side: input.side,
    price: input.price ?? script.referencePrice,
    triggerSummary:
      input.triggerSummary?.trim() || summarizeStrategyRule(strategy),
    note:
      input.note.trim() ||
      `${input.side} signal dispatched via ${strategy.name}.`,
    source: input.source ?? "curator_simulated",
    dispatchedAt: nowIso,
  };

  if (input.price !== undefined) {
    const sIdx = state.scripts.findIndex((s) => s.id === script.id);
    if (sIdx !== -1) {
      state.scripts[sIdx] = {
        ...state.scripts[sIdx],
        referencePrice: input.price,
        updatedAt: nowIso,
      };
    }
  }

  state.signals = [signal, ...state.signals];
  saveState(state);

  const suppressedByMute =
    state.mutes.mutedScriptIds.includes(script.id) ||
    state.mutes.mutedStrategyIds.includes(strategy.id);

  const response: DispatchSignalResponse = {
    signal,
    updatedBinding,
    cooldownWarning,
    suppressedByMute,
  };

  recordAudit("POST", "/api/signals/dispatch", 201, input, {
    signalId: signal.id,
    symbol: signal.symbol,
    side: signal.side,
    bindingState: updatedBinding?.state ?? "unbound",
    suppressedByMute,
  });

  return clone(response);
}

// --- /api/push/subscribe ---

export async function stubGetSnapshot(): Promise<SignalDeskStateSnapshot> {
  return clone(loadState());
}

export async function stubSavePushSubscription(
  input: PushSubscribeRequest,
): Promise<PushSubscribeResponse> {
  const state = loadState();
  state.pushSubscription = input.subscription;
  state.pushEnabled = input.enabled;
  state.mutes = {
    mutedScriptIds: Array.from(new Set(input.mutes.mutedScriptIds)),
    mutedStrategyIds: Array.from(new Set(input.mutes.mutedStrategyIds)),
  };
  saveState(state);

  const response: PushSubscribeResponse = {
    ok: true,
    subscriptionId: generateId("sub"),
    enabled: state.pushEnabled,
    storedAt: new Date().toISOString(),
    mutes: state.mutes,
  };

  recordAudit("POST", "/api/push/subscribe", 200, input, response);
  return clone(response);
}

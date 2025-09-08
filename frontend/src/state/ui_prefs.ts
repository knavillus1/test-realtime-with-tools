export type UiPrefs = {
  model: string | undefined;
  voice: string | undefined;
  allowCamera: boolean | undefined;
  enableMcp: boolean | undefined;
  mcpEndpoint: string | undefined;
  mcpToken: string | undefined;
  mode: string | undefined; // e.g., "server_vad" | "client_vad"
  threshold: number | undefined;
  prefixMs: number | undefined;
  silenceMs: number | undefined;
  eagerness: number | undefined;
  styleText: string | undefined;
  debug: boolean | undefined;
  theme: string | undefined; // e.g., "light"
};

// Namespace v2 for Phase 2 persistence
const NS = "voice.ui.v2";

function k(name: keyof UiPrefs) {
  return `${NS}.${name}`;
}

export function getPref<K extends keyof UiPrefs>(key: K): UiPrefs[K] {
  try {
    const raw = localStorage.getItem(k(key));
    if (raw == null) return undefined as UiPrefs[K];
    if (key === "debug" || key === "allowCamera" || key === "enableMcp") return (raw === "true") as UiPrefs[K];
    if (key === "threshold" || key === "prefixMs" || key === "silenceMs" || key === "eagerness") {
      const n = Number(raw);
      return (Number.isFinite(n) ? (n as any) : undefined) as UiPrefs[K];
    }
    return raw as UiPrefs[K];
  } catch {
    return undefined as UiPrefs[K];
  }
}

export function setPref<K extends keyof UiPrefs>(key: K, value: UiPrefs[K]): void {
  try {
    if (value === undefined || value === null) {
      localStorage.removeItem(k(key));
      return;
    }
    if (typeof value === "boolean") {
      localStorage.setItem(k(key), value ? "true" : "false");
    } else {
      localStorage.setItem(k(key), String(value));
    }
  } catch {
    // ignore storage errors
  }
}

export function loadPrefs(): UiPrefs {
  return {
    model: getPref("model"),
    voice: getPref("voice"),
    allowCamera: getPref("allowCamera"),
    enableMcp: getPref("enableMcp"),
    mcpEndpoint: getPref("mcpEndpoint"),
    mcpToken: getPref("mcpToken"),
    mode: getPref("mode"),
    threshold: getPref("threshold"),
    prefixMs: getPref("prefixMs"),
    silenceMs: getPref("silenceMs"),
    eagerness: getPref("eagerness"),
    styleText: getPref("styleText"),
    debug: getPref("debug"),
    theme: getPref("theme"),
  };
}

export function savePrefs(update: Partial<UiPrefs>): void {
  Object.entries(update).forEach(([key, value]) => setPref(key as keyof UiPrefs, value as any));
}

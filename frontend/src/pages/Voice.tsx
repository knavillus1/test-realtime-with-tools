import { useEffect, useMemo, useRef, useState } from "react";
import { createRealtimeAgentClient, type AgentClient } from "../agents/realtime_agent";
import { getPref, setPref } from "../state/ui_prefs";
import voiceOptions from "../config/voice_options.json";
import TurnDetectionControls, { type TurnPrefs } from "../ui/TurnDetectionControls";
import CameraToggle from "../ui/CameraToggle";
import McpToggle from "../ui/McpToggle";
import DebugPanel from "../ui/DebugPanel";
import "../theme.css";
import { captureCameraFrame } from "../tools/capture_camera";
import { mcpProxyStub } from "../tools/mcp_proxy_stub";

export default function VoicePage() {
  const [state, setState] = useState<ReturnType<AgentClient["getState"]>>("idle");
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const [theme, setTheme] = useState<string>(() => (getPref("theme") as string) ?? "default");
  const [model, setModel] = useState<string>(() => (getPref("model") as string) ?? "gpt-realtime");
  const [voice, setVoice] = useState<string>(() => (getPref("voice") as string) ?? voiceOptions.default);
  const [styleText, setStyleText] = useState<string>(() => (getPref("styleText") as string) ?? "");
  const [debug, setDebug] = useState<boolean>(() => (getPref("debug") as boolean) ?? false);
  const clientRef = useRef<AgentClient | null>(null);
  const [lastEvent, setLastEvent] = useState<string>("");
  const [capturing, setCapturing] = useState<boolean>(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    setPref("theme", theme);
  }, [theme]);

  const client = useMemo(() => {
    const c = createRealtimeAgentClient(
      { tokenUrl: "/api/realtime/token", model, voice, style: styleText },
      {
        onStateChange: (s) => setState(s),
        onError: (e) => setError(String(e)),
        onEvent: (type) => setLastEvent(type),
      }
    );
    clientRef.current = c;
    return c;
  }, [model, voice, styleText]);

  useEffect(() => { setMuted(clientRef.current?.isMuted() ?? false); }, [state]);

  // Hotkeys
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      const isTyping = tag === "input" || tag === "textarea" || (e.target as HTMLElement | null)?.isContentEditable;
      if (isTyping) return;
      if (e.code === "Space") { e.preventDefault(); (state === "connected" || state === "requesting-permission") ? onStop() : onStart(); }
      if ((e.ctrlKey || e.metaKey) && (e.key === "m" || e.key === "M")) { e.preventDefault(); onToggleMute(); }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [state, muted]);

  async function onStart() {
    setError(null);
    try { await client.start(); } catch (e) { setError(friendly(String(e ?? ""))); }
  }
  async function onStop() {
    setError(null);
    try { await client.stop(); } catch { setError("Stop failed unexpectedly. Try again or reload the page."); }
  }
  function onToggleMute() { if (clientRef.current?.isMuted()) { clientRef.current.unmute(); setMuted(false); } else { clientRef.current?.mute(); setMuted(true); } }

  function onTurnPrefsChange(p: TurnPrefs) {
    const td =
      p.mode === "disabled"
        ? { type: "none" }
        : p.mode === "normal"
        ? { type: "server_vad", threshold: p.threshold, prefixMs: p.prefixMs, silenceMs: p.silenceMs }
        : { type: "server_vad", semantic: { eagerness: p.eagerness } };
    clientRef.current?.update({ turnDetection: td });
  }

  function onVoiceChange(v: string) {
    setVoice(v);
    setPref("voice", v);
    clientRef.current?.update({ voice: v });
  }
  function onStyleChange(t: string) {
    setStyleText(t);
    setPref("styleText", t);
    clientRef.current?.update({ instructions: t });
  }
  function onModelChange(m: string) {
    setModel(m);
    setPref("model", m);
    clientRef.current?.update({ model: m });
  }

  function onCameraToggle(enabled: boolean) {
    clientRef.current?.setTool("capture_camera", async () => {
      if (!enabled) {
        return { status: "denied", message: "Camera capture disabled by user" };
      }
      try {
        setCapturing(true);
        const result = await captureCameraFrame();
        return result;
      } finally {
        // Briefly show indicator
        setTimeout(() => setCapturing(false), 400);
      }
    });
  }

  function onMcpToggle(enabled: boolean, endpoint: string, token: string) {
    // No network calls; register a stub tool when enabled
    clientRef.current?.setTool("mcp_proxy", async (args: any) => {
      if (!enabled) return { status: "disabled", message: "MCP tools are disabled" };
      // Ignore endpoint/token; return stubbed response
      return mcpProxyStub(args);
    });
  }

  return (
    <div className="app">
      <section className="card" aria-label="Configuration">
        <h1 style={{ margin: 0, display: "flex", gap: 10, alignItems: "center" }}>Configuration</h1>
        <div className="row" style={{ marginTop: 16 }}>
          <label>Theme</label>
          <div className="grid3">
            {[
              { id: "default", label: "Aurora" },
              { id: "sunset", label: "Sunset" },
              { id: "seafoam", label: "Seafoam" },
            ].map((t) => (
              <button key={t.id} className="btn secondary" aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="row">
          <CameraToggle onChange={onCameraToggle} />
          {capturing && <span style={{ marginLeft: 12, color: "#888" }}>📷 Capturing…</span>}
        </div>

        <div className="row">
          <McpToggle onChange={onMcpToggle} />
        </div>

        <div className="row">
          <label htmlFor="modelInput">Model</label>
          <input
            id="modelInput"
            type="text"
            aria-label="Model name"
            value={model}
            onChange={(e) => onModelChange((e.target as HTMLInputElement).value)}
          />
        </div>

        <div className="row">
          <label htmlFor="voiceSelect">Voice</label>
          <select id="voiceSelect" aria-label="Select voice" value={voice} onChange={(e) => onVoiceChange(e.target.value)}>
            {voiceOptions.voices.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </div>

        <div className="row">
          <label htmlFor="styleText">Voice Instructions</label>
          <textarea id="styleText" rows={3} placeholder="e.g., Speak in a friendly, helpful tone." value={styleText} onChange={(e) => onStyleChange(e.target.value)} />
        </div>

        <div className="row">
          <TurnDetectionControls onChange={onTurnPrefsChange} />
        </div>

        <div className="row" style={{ color: "var(--muted)", fontSize: 13 }}>
          <span className="kbd">⌘/Ctrl</span> + <span className="kbd">M</span> to Mute • <span className="kbd">Space</span> to Start/Stop
        </div>
      </section>

      <section className="card" aria-label="Session">
        <h1 style={{ margin: 0 }}>Session</h1>
        <div className="actions" style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 8, marginBottom: 16 }}>
          <button className="btn" aria-pressed={state === "connected"} onClick={onStart} disabled={state === "connecting" || state === "connected"}>▶️ Start</button>
          <button
            className="btn secondary"
            aria-label="Stop session"
            onClick={onStop}
            disabled={state !== "connected" && state !== "requesting-permission"}
          >
            ⏹ Stop
          </button>
          <button className="btn secondary" aria-pressed={muted} onClick={onToggleMute} disabled={state !== "connected"}>{muted ? "🔈 Unmute" : "🔇 Mute"}</button>
          <span className="status"><span className={`dot ${state === "connected" ? "live" : ""}`}></span> <span>{state === "connected" ? "Connected" : state === "connecting" ? "Connecting" : "Disconnected"}</span></span>
        </div>

        {error && <div style={{ color: "#ff9aa2", marginBottom: 12 }}>{error}</div>}

        <label>Debug Log</label>
        {debug && lastEvent && (
          <div style={{ color: "#888", fontSize: 12, marginBottom: 6 }}>Last event: {lastEvent}</div>
        )}
        <DebugPanel visible={debug} />
        <label style={{ display: "inline-flex", gap: 6, alignItems: "center", marginTop: 8 }}>
          <input type="checkbox" checked={debug} onChange={(e) => { setDebug(e.target.checked); setPref("debug", e.target.checked); }} />
          Debug
        </label>
      </section>
    </div>
  );
}

function friendly(msg: string): string {
  if (msg.includes("Microphone permission denied")) {
    return "Microphone permission denied. Please allow mic access in your browser and click Start again.";
  }
  if (msg.includes("Token fetch failed")) {
    return "Could not get a realtime token from the server. Ensure the backend is running and configured.";
  }
  if (msg.includes("Realtime connection failed")) {
    return "Could not establish a realtime connection. Check network connectivity and try again.";
  }
  return msg;
}

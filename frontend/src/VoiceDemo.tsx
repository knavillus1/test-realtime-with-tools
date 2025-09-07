import { useEffect, useMemo, useRef, useState } from "react";
import { getPref, setPref } from "./state/ui_prefs";
import voiceOptions from "./config/voice_options.json";
import DebugPanel from "./ui/DebugPanel";
import type { RealtimeClient, SessionState } from "@realtime-client/webrtc";
import { createRealtimeClient } from "@realtime-client/webrtc";

type Props = {
  tokenUrl?: string;
  model?: string;
  voice?: string;
  style?: string; // initial style (overridden by saved value if present)
};

export default function VoiceDemo(props: Props) {
  const [state, setState] = useState<SessionState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  // Initialize from localStorage (or provided prop) to avoid overwriting saved value on first mount
  const [styleText, setStyleText] = useState<string>(() => getPref("styleText") ?? (props.style ?? ""));
  const [voice, setVoice] = useState<string>(voiceOptions.default);
  const [debug, setDebug] = useState<boolean>(false);
  const clientRef = useRef<RealtimeClient | null>(null);

  const client = useMemo(() => {
    const c = createRealtimeClient(
      {
        tokenUrl: props.tokenUrl ?? "/api/realtime/token",
        model: props.model,
        voice: voice || props.voice,
        // Apply current style text at session start
        style: styleText || props.style,
      },
      {
        onStateChange: (s) => setState(s),
        onError: (e) => setError(String(e)),
      }
    );
    clientRef.current = c;
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.tokenUrl, props.model, props.voice, voice, styleText, props.style]);

  useEffect(() => {
    setMuted(clientRef.current?.isMuted() ?? false);
  }, [state]);

  // Persist style instructions across reloads
  useEffect(() => {
    setPref("styleText", styleText ?? "");
  }, [styleText]);

  // Load voice from prefs or use default
  useEffect(() => {
    const saved = getPref("voice");
    if (typeof saved === "string" && saved) setVoice(saved);
    else if (props.voice) setVoice(props.voice);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load debug toggle
  useEffect(() => {
    const saved = getPref("debug");
    if (typeof saved === "boolean") setDebug(saved);
  }, []);

  // (moved above)

  useEffect(() => {
    if (voice) setPref("voice", voice);
  }, [voice]);

  useEffect(() => {
    setPref("debug", !!debug);
  }, [debug]);

  // Global hotkeys: Space to Start/Stop, Cmd/Ctrl+M to Mute/Unmute
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      const isTyping = tag === "input" || tag === "textarea" || (e.target as HTMLElement | null)?.isContentEditable;
      if (isTyping) return;

      if (e.code === "Space") {
        e.preventDefault();
        if (state === "connected" || state === "requesting-permission") onStop();
        else onStart();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === "m" || e.key === "M")) {
        e.preventDefault();
        onToggleMute();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, muted]);

  async function onStart() {
    setError(null);
    try {
      await client.start();
    } catch (e) {
      const msg = String(e ?? "");
      let friendly = msg;
      if (msg.includes("Microphone permission denied")) {
        friendly =
          "Microphone permission denied. Please allow mic access in your browser and click Start again.";
      } else if (msg.includes("Token fetch failed")) {
        friendly =
          "Could not get a realtime token from the server. Ensure the backend is running and configured.";
      } else if (msg.includes("Realtime connection failed")) {
        friendly =
          "Could not establish a realtime connection. Check network connectivity and try again.";
      }
      setError(friendly);
    }
  }

  async function onStop() {
    setError(null);
    try {
      await client.stop();
    } catch (e) {
      setError("Stop failed unexpectedly. Try again or reload the page.");
    }
  }

  function onToggleMute() {
    if (clientRef.current?.isMuted()) {
      clientRef.current.unmute();
      setMuted(false);
    } else {
      clientRef.current?.mute();
      setMuted(true);
    }
  }

  return (
    <div style={{ marginTop: 32 }}>
      <h2>Realtime Voice Demo</h2>
      <p style={{ color: "#555", marginTop: -8 }}>
        Chrome only (Phase 1). Mic permission required on Start.
      </p>
      <div style={{ marginTop: 12 }}>
        <label htmlFor="styleText" style={{ display: "block", fontWeight: 600 }}>
          Style Instructions
        </label>
        <textarea
          id="styleText"
          aria-label="Style instructions"
          placeholder="e.g., Speak calmly, with a friendly and encouraging tone. Keep responses brief."
          value={styleText}
          onChange={(e) => setStyleText(e.target.value)}
          rows={4}
          style={{ width: "100%", fontFamily: "inherit", marginTop: 6 }}
        />
      </div>
      <div style={{ marginTop: 12 }}>
        <label htmlFor="voiceSelect" style={{ display: "block", fontWeight: 600 }}>
          Voice
        </label>
        <select
          id="voiceSelect"
          aria-label="Voice selection"
          value={voice}
          onChange={(e) => setVoice(e.target.value)}
          style={{ marginTop: 6 }}
        >
          {voiceOptions.voices.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button aria-label="Start session" onClick={onStart} disabled={state === "connecting" || state === "connected"}>
          {state === "connecting" ? "Connecting..." : state === "connected" ? "Connected" : "Start"}
        </button>
        <button aria-label="Stop session" onClick={onStop} disabled={state !== "connected" && state !== "requesting-permission"}>
          Stop
        </button>
        <button aria-label={muted ? "Unmute" : "Mute"} onClick={onToggleMute} disabled={state !== "connected"}>
          {muted ? "Unmute" : "Mute"}
        </button>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, marginLeft: 8 }}>
          <input
            aria-label="Toggle debug panel"
            type="checkbox"
            checked={debug}
            onChange={(e) => setDebug(e.target.checked)}
          />
          Debug
        </label>
      </div>
      <div style={{ marginTop: 8, fontSize: 12, color: "#666" }}>
        State: <code>{state}</code>
      </div>
      {error && (
        <div style={{ color: "crimson", marginTop: 8 }}>
          {error}
        </div>
      )}
      <DebugPanel visible={debug} />
    </div>
  );
}

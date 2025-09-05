import { useEffect, useMemo, useRef, useState } from "react";
import type { RealtimeClient, SessionState } from "@realtime-client/webrtc";
import { createRealtimeClient } from "@realtime-client/webrtc";

type Props = {
  tokenUrl?: string;
  model?: string;
  voice?: string;
  style?: string;
};

export default function VoiceDemo(props: Props) {
  const [state, setState] = useState<SessionState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const clientRef = useRef<RealtimeClient | null>(null);

  const client = useMemo(() => {
    const c = createRealtimeClient(
      {
        tokenUrl: props.tokenUrl ?? "/api/realtime/token",
        model: props.model,
        voice: props.voice,
        style: props.style,
      },
      {
        onStateChange: (s) => setState(s),
        onError: (e) => setError(String(e)),
      }
    );
    clientRef.current = c;
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.tokenUrl, props.model, props.voice, props.style]);

  useEffect(() => {
    setMuted(clientRef.current?.isMuted() ?? false);
  }, [state]);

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
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button onClick={onStart} disabled={state === "connecting" || state === "connected"}>
          {state === "connecting" ? "Connecting..." : state === "connected" ? "Connected" : "Start"}
        </button>
        <button onClick={onStop} disabled={state !== "connected" && state !== "requesting-permission"}>
          Stop
        </button>
        <button onClick={onToggleMute} disabled={state !== "connected"}>
          {muted ? "Unmute" : "Mute"}
        </button>
      </div>
      <div style={{ marginTop: 8, fontSize: 12, color: "#666" }}>
        State: <code>{state}</code>
      </div>
      {error && (
        <div style={{ color: "crimson", marginTop: 8 }}>
          {error}
        </div>
      )}
    </div>
  );
}

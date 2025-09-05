export type TokenResponse = {
  /** Ephemeral token string minted by backend */
  token: string;
  /** Optional model to be used by the realtime endpoint */
  model?: string;
  /** Expiration epoch seconds (if provided) */
  expires_at?: number;
};

export type ClientConfig = {
  /** Backend route that mints ephemeral tokens */
  tokenUrl?: string; // default: "/api/realtime/token"
  /** Realtime WebRTC offer URL; OpenAI's default shown below. */
  realtimeUrl?: string; // default: "https://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview"
  /** ICE servers for peer connection */
  iceServers?: RTCIceServer[];
  /** Optional preferred microphone deviceId */
  deviceId?: string;
  /** Optional default model override (if token doesn't include one) */
  model?: string;
  /** Optional voice/style hints reserved for future use */
  voice?: string;
  style?: string;
  /** Provide an existing audio element for remote playback */
  remoteAudioElement?: HTMLAudioElement;
};

export type LifecycleHandlers = {
  onStateChange?: (state: SessionState) => void;
  onError?: (error: unknown) => void;
  onLog?: (msg: string, context?: Record<string, unknown>) => void;
};

export type SessionState =
  | "idle"
  | "requesting-permission"
  | "fetching-token"
  | "connecting"
  | "connected"
  | "stopped"
  | "error";

export type RealtimeClient = {
  start(): Promise<void>;
  stop(): Promise<void>;
  mute(): void;
  unmute(): void;
  isMuted(): boolean;
  getState(): SessionState;
  getPeerConnection(): RTCPeerConnection | null;
  getLocalStream(): MediaStream | null;
  getRemoteStream(): MediaStream | null;
};

export function createRealtimeClient(
  config: ClientConfig = {},
  handlers: LifecycleHandlers = {}
): RealtimeClient {
  const tokenUrl = config.tokenUrl ?? "/api/realtime/token";
  const realtimeUrl =
    config.realtimeUrl ??
    "https://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview";
  const iceServers =
    config.iceServers ?? ([{ urls: "stun:stun.l.google.com:19302" }] as RTCIceServer[]);

  let state: SessionState = "idle";
  let pc: RTCPeerConnection | null = null;
  let localStream: MediaStream | null = null;
  let remoteStream: MediaStream | null = null;
  let localAudioTrack: MediaStreamTrack | null = null;
  let didAutoRetry = false;

  const log = (msg: string, context: Record<string, unknown> = {}) => {
    if (handlers.onLog) handlers.onLog(msg, context);
    // Minimal console logs, no PII
    console.debug(`[realtime-client] ${msg}`, context);
  };

  const setState = (s: SessionState) => {
    state = s;
    handlers.onStateChange?.(s);
  };

  const fail = (err: unknown) => {
    console.error("[realtime-client] error", err);
    handlers.onError?.(err);
    setState("error");
  };

  async function fetchToken(): Promise<TokenResponse> {
    setState("fetching-token");
    const res = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        // reserve space for future options (voice/style)
        voice: config.voice,
        style: config.style,
      }),
    });
    if (!res.ok) {
      throw new Error(`Token fetch failed (HTTP ${res.status})`);
    }
    const data = (await res.json()) as TokenResponse;
    if (!data?.token) throw new Error("Token missing in response");
    return data;
  }

  async function start(): Promise<void> {
    try {
      if (pc) await stop();
      setState("requesting-permission");
      try {
        localStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            deviceId: config.deviceId ? { exact: config.deviceId } : undefined,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
      } catch (e: any) {
        // Provide clearer error messages for common mic issues
        const name = e?.name || "Error";
        if (name === "NotAllowedError") {
          throw new Error(
            "Microphone permission denied. Please allow mic access and try again."
          );
        }
        if (name === "NotFoundError") {
          throw new Error(
            "No microphone found. Please connect a mic and try again."
          );
        }
        throw e;
      }
      localAudioTrack = localStream.getAudioTracks()[0] ?? null;

      const token = await fetchToken();
      log("token acquired");

      setState("connecting");
      pc = new RTCPeerConnection({ iceServers });
      didAutoRetry = false; // reset on fresh start

      pc.addEventListener("connectionstatechange", () => {
        const cs = pc?.connectionState;
        log("connection state", { state: cs });
        // Attempt a single auto-retry on transient failures
        if (!didAutoRetry && (cs === "failed" || cs === "disconnected")) {
          didAutoRetry = true;
          log("auto-retry: attempting to reconnect once");
          // Try tear down + restart quickly
          stop()
            .catch(() => {})
            .finally(() => {
              setTimeout(() => {
                start().catch((e) => fail(e));
              }, 500);
            });
        }
      });

      // Remote audio sink
      remoteStream = new MediaStream();
      pc.addEventListener("track", (ev) => {
        log("remote track added", { kind: ev.track.kind });
        remoteStream?.addTrack(ev.track);
        // Attach to provided element or create one silently
        let el = config.remoteAudioElement;
        if (!el) {
          el = document.createElement("audio");
          el.autoplay = true;
          el.playsInline = true;
          el.controls = false;
          el.style.display = "none";
          document.body.appendChild(el);
          config.remoteAudioElement = el;
        }
        el.srcObject = remoteStream!;
      });

      // Attach local track for upstream audio
      if (localAudioTrack) {
        pc.addTrack(localAudioTrack, localStream);
      }

      // Data channel is optional; can be used for signaling/messages later
      pc.createDataChannel("oai-events");

      const offer = await pc.createOffer({ offerToReceiveAudio: true });
      await pc.setLocalDescription(offer);

      // Exchange SDP with the Realtime endpoint
      const model = token.model ?? config.model ?? "gpt-4o-realtime-preview";
      const url = new URL(realtimeUrl);
      if (!url.searchParams.get("model")) url.searchParams.set("model", model);

      const sdpRes = await fetch(url.toString(), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token.token}`,
          "Content-Type": "application/sdp",
        },
        body: offer.sdp ?? "",
      });
      if (!sdpRes.ok) {
        throw new Error(`Realtime connection failed (HTTP ${sdpRes.status})`);
      }
      const answerSdp = await sdpRes.text();
      await pc.setRemoteDescription({ type: "answer", sdp: answerSdp });
      setState("connected");
      log("session connected");
    } catch (err) {
      fail(err);
      throw err; // propagate for caller awareness
    }
  }

  async function stop(): Promise<void> {
    try {
      if (pc) {
        pc.getSenders().forEach((s) => {
          try {
            s.track?.stop();
          } catch {}
        });
        pc.close();
      }
    } finally {
      pc = null;
      if (localStream) {
        localStream.getTracks().forEach((t) => t.stop());
      }
      localStream = null;
      localAudioTrack = null;
      remoteStream = null;
      setState("stopped");
      log("session stopped");
    }
  }

  function mute() {
    if (localAudioTrack) localAudioTrack.enabled = false;
  }

  function unmute() {
    if (localAudioTrack) localAudioTrack.enabled = true;
  }

  function isMuted(): boolean {
    return localAudioTrack ? !localAudioTrack.enabled : false;
  }

  function getState(): SessionState {
    return state;
  }

  function getPeerConnection(): RTCPeerConnection | null {
    return pc;
  }

  function getLocalStream(): MediaStream | null {
    return localStream;
  }

  function getRemoteStream(): MediaStream | null {
    return remoteStream;
  }

  return {
    start,
    stop,
    mute,
    unmute,
    isMuted,
    getState,
    getPeerConnection,
    getLocalStream,
    getRemoteStream,
  };
}

/*
  Realtime Agent client wrapper for the browser using the OpenAI TypeScript Agents SDK.

  Provides a minimal interface similar to the legacy client so the UI code can
  start/stop, mute/unmute, and send live session updates (model/voice/turns/instructions).

  Notes:
  - This module assumes an ephemeral token endpoint at /api/realtime/token
  - Default turn detection is server VAD; callers can update via update()
  - Event handlers surface transcript/response/tool_call/tool_result events
*/

export type ClientState = "idle" | "connecting" | "requesting-permission" | "connected";

export type AgentClientHandlers = {
  onStateChange?: (s: ClientState) => void;
  onError?: (err: unknown) => void;
  onEvent?: (type: string, payload: unknown) => void;
};

export type AgentClientConfig = {
  tokenUrl: string; // e.g., "/api/realtime/token"
  model?: string; // default model; UI may update via update()
  voice?: string; // default voice; UI may update via update()
  style?: string; // optional system instructions/persona
};

export type AgentClient = {
  start: () => Promise<void>;
  stop: () => Promise<void>;
  update: (opts: Record<string, unknown>) => void;
  isMuted: () => boolean;
  mute: () => void;
  unmute: () => void;
  getState: () => ClientState;
  setTool: (name: string, handler: (args: any) => Promise<any> | any) => void;
  unsetTool: (name: string) => void;
};

type AnySession = any; // Avoid tight coupling to SDK types at compile time

export function createRealtimeAgentClient(
  cfg: AgentClientConfig,
  handlers: AgentClientHandlers = {}
): AgentClient {
  let state: ClientState = "idle";
  let session: AnySession | null = null;
  let muted = false;
  const pendingTools = new Map<string, (args: any) => Promise<any> | any>();

  function setState(s: ClientState) {
    state = s;
    handlers.onStateChange?.(s);
  }

  async function fetchToken(): Promise<{ token: string; model?: string }>
  {
    // Prefer POST to allow style/voice passing; accept GET as well
    const body: Record<string, unknown> = {
      model: cfg.model ?? undefined,
      voice: cfg.voice ?? undefined,
      style: cfg.style ?? undefined,
    };
    try {
      const resp = await fetch(cfg.tokenUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!resp.ok) throw new Error(`Token fetch failed: HTTP ${resp.status}`);
      const data = (await resp.json()) as any;
      if (!data?.token) throw new Error("Token fetch failed: missing token");
      return { token: data.token, model: data.model };
    } catch (err) {
      throw new Error(`Token fetch failed: ${String((err as Error)?.message || err)}`);
    }
  }

  async function start() {
    if (state === "connecting" || state === "connected") return;
    setState("connecting");

    // Request mic permission early to surface browser prompt
    setState("requesting-permission");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Immediately stop tracks; SDK will manage capture
      stream.getTracks().forEach((t) => t.stop());
    } catch (err) {
      setState("idle");
      handlers.onError?.(new Error("Microphone permission denied"));
      return;
    }

    try {
      const [{ token }, sdk] = await Promise.all([
        fetchToken(),
        import("@openai/agents/realtime") as unknown as Promise<any>,
      ]);

      const { RealtimeAgent, RealtimeSession } = (sdk || {}) as any;
      if (!RealtimeAgent || !RealtimeSession) {
        throw new Error("Realtime SDK not available");
      }

      const agent = new RealtimeAgent({
        // Additional defaults can be provided via session.update after connect
      });

      session = new RealtimeSession({
        agent,
        turnDetection: { type: "server_vad" },
      });

      // Wire core events to handler
      const on = (event: string, cb: (p: unknown) => void) => {
        try { session?.on?.(event, cb); } catch { /* no-op */ }
      };
      on("transcript", (p) => handlers.onEvent?.("transcript", p));
      on("response", (p) => handlers.onEvent?.("response", p));
      on("tool_call", (p) => handlers.onEvent?.("tool_call", p));
      on("tool_result", (p) => handlers.onEvent?.("tool_result", p));
      on("interrupt", (p) => handlers.onEvent?.("interrupt", p));

      await session.connect({ apiKey: token });

      // Register any pending tools on the fresh session
      try {
        for (const [name, handler] of pendingTools.entries()) {
          // Try a few known registration shapes
          if (session?.tools?.register) {
            session.tools.register({
              name,
              description: name,
              inputSchema: { type: "object", properties: {} },
              execute: handler,
            });
          } else if (session?.registerTool) {
            session.registerTool(name, handler);
          } else if (agent?.tools?.register) {
            agent.tools.register({ name, execute: handler } as any);
          }
        }
      } catch {
        // Ignore tool registration failures in dev
      }
      setState("connected");
    } catch (err) {
      setState("idle");
      handlers.onError?.(new Error(`Realtime connection failed: ${String((err as Error)?.message || err)}`));
    }
  }

  async function stop() {
    try {
      if (session) {
        try { await session.disconnect?.(); } catch { /* ignore */ }
      }
    } finally {
      session = null;
      setState("idle");
    }
  }

  function update(opts: Record<string, unknown>) {
    try { session?.update?.(opts); } catch { /* ignore */ }
  }

  function isMuted() { return muted; }
  function mute() {
    muted = true;
    try { session?.update?.({ inputAudio: { muted: true } }); } catch { /* ignore */ }
  }
  function unmute() {
    muted = false;
    try { session?.update?.({ inputAudio: { muted: false } }); } catch { /* ignore */ }
  }

  return {
    start,
    stop,
    update,
    isMuted,
    mute,
    unmute,
    getState: () => state,
    setTool(name: string, handler: (args: any) => Promise<any> | any) {
      pendingTools.set(name, handler);
      try {
        if (!session) return;
        if (session?.tools?.register) {
          session.tools.register({
            name,
            description: name,
            inputSchema: { type: "object", properties: {} },
            execute: handler,
          });
        } else if (session?.registerTool) {
          session.registerTool(name, handler);
        }
      } catch {
        // ignore
      }
    },
    unsetTool(name: string) {
      pendingTools.delete(name);
      try {
        if (!session) return;
        if (session?.tools?.unregister) {
          session.tools.unregister(name);
        } else if (session?.unregisterTool) {
          session.unregisterTool(name);
        }
      } catch {
        // ignore
      }
    },
  };
}

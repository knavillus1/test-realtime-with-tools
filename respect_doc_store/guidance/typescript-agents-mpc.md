
# OpenAI TypeScript Agents SDK + Realtime (WebRTC) — Technical Spec

> **Scope**: Deep-dive of the TypeScript Agents SDK surface area and how to use it for **browser-based voice agents** over **WebRTC**, including **tool calling** (local + MCP) and a **camera capture** example. Azure OpenAI notes are included where URLs or versions differ.

---

## 0) Packages & Docs

- **Primary package**: `@openai/agents` (core), with realtime helpers in `@openai/agents/realtime`  
- **Key docs**: TypeScript API reference for classes like `Agent`, `RealtimeAgent`, `RealtimeSession`, `tool`, `handoff`, MCP helpers, and tracing. See the official API reference nav for these exact classes and type aliases.  
- **Realtime API** (WebRTC): session lifecycle, ephemeral keys, VAD, `session.update`/`response.create` events

References:
- OpenAI Agents SDK TypeScript docs and API reference (classes, types, guides).  
- Realtime WebRTC guide (OpenAI Platform).  
- Azure OpenAI Realtime WebRTC guide (URLs, regions, API version).

---

## 1) Install

```bash
npm i @openai/agents zod
```

> The SDK ships small, TS-first primitives: **Agents**, **Tools**, **Handoffs**, **Guardrails**, **Tracing**, and **Realtime Agents** for voice.

---

## 2) Core Types & Concepts (TypeScript)

### 2.1 Agents (text)

```ts
import { Agent, run, tool, handoff } from "@openai/agents";

// Plain text agent
const assistant = new Agent({
  name: "Assistant",
  instructions: "You are a helpful assistant.",
});

const result = await run(assistant, "Write a haiku about recursion.");
console.log(result.finalOutput);
```

**Highlights** (see API Reference):
- `Agent` — defines `name`, `instructions`, optional `tools`, `guardrails`, and hooks.
- `run(agent, input, options?)` — executes the agent loop (tools, retries, streaming). Returns `RunResult`/`StreamedRunResult`.
- `tool(fn)` — wraps a TS function as a **function tool** with JSON schema.
- `handoff(otherAgent)` — returns a **Handoff** tool to delegate work to another agent.

### 2.2 Tools (function-calling)

```ts
import { tool } from "@openai/agents";

export const getWeather = tool({
  name: "get_weather",
  description: "Get current weather for a city",
  parameters: {
    type: "object",
    properties: { city: { type: "string" } },
    required: ["city"],
  },
  execute: async ({ city }) => {
    // Call your backend or a public API
    const r = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
    return await r.json();
  },
});
```

Attach to an agent and let the model **auto-call** tools:
```ts
const assistant = new Agent({
  name: "Assistant",
  instructions: "Be concise. Use tools when helpful.",
  tools: [getWeather],
  toolChoice: "auto",
});
```

### 2.3 Handoffs (multi-agent orchestration)

```ts
import { Agent, handoff } from "@openai/agents";

const math = new Agent({
  name: "Math",
  instructions: "You only solve equations. Be exact.",
});

const router = new Agent({
  name: "Router",
  instructions: "If the user asks math, hand off to Math; else answer yourself.",
  tools: [handoff(math)],
});
```

### 2.4 Guardrails & Tracing (glance)

- **Guardrails**: define input or output checks (e.g., JSON-schema, custom functions). Tripwires can short-circuit a run.
- **Tracing**: built-in tracing spans exportable via console or OpenAI tracing exporters. Useful for debugging and evaluation.

---

## 3) Realtime (WebRTC) in the Browser

### 3.1 Realtime Agent + Session

```ts
import { RealtimeAgent, RealtimeSession } from "@openai/agents/realtime";

export const voiceAgent = new RealtimeAgent({
  name: "Assistant",
  instructions: "You are a friendly voice agent. Keep replies under 20 seconds.",
  // tools: [...], // you can add tools here (see §4)
});

// Browser-only: auto wires mic/speaker via WebRTC
export const session = new RealtimeSession(voiceAgent, {
  // Optional session options
  turnDetection: { type: "server_vad" }, // server-side VAD for natural turns
});
```

### 3.2 Connect via ephemeral key

> Never ship your long-lived API key to the browser. Your backend mints a **short-lived ephemeral key** via a Sessions endpoint and returns it to the client. The browser uses this key for the **SDP exchange** that establishes WebRTC.

```ts
async function getEphemeralKey() {
  const r = await fetch("/realtime/session", { method: "POST" });
  const { ephemeralKey } = await r.json();
  return ephemeralKey;
}

export async function startVoice() {
  const apiKey = await getEphemeralKey();
  await session.connect({ apiKey }); // handles SDP offer/answer + audio tracks
  await session.update({
    temperature: 0.7,
    instructions: "Be concise and upbeat.",
  });
  await session.say("Hello! Ready when you are.");
}

export function stopVoice() {
  session.disconnect();
}
```

**Session events** (high-level):
- `transcript` — incremental ASR deltas for user speech
- `response` — model response (text/SSML) ready
- `tool_call` / `tool_result` — lifecycle of tool execution
- `response.started` / `response.completed` — playback timing cues
- `interrupt` — user speaks over model; stop TTS

(Exact event type names are exposed in `RealtimeSessionEventTypes`.)

---

## 4) Tool Calling **in the Browser** (local + proxy)

### 4.1 Local function tools

The SDK will run your tool’s `execute` in the browser and stream results back to the model during the realtime session:

```ts
import { tool } from "@openai/agents/realtime";

const localClock = tool({
  name: "local_clock",
  description: "Return the client-side local time",
  parameters: { type: "object", properties: {} },
  execute: async () => ({ now: new Date().toISOString() }),
});

voiceAgent.tools = [...(voiceAgent.tools ?? []), localClock];
```

### 4.2 **MCP-backed** tools (browser proxy)

If you expose an MCP server (HTTP/WebSocket) that hosts tools, create a **proxy tool** that relays calls to it:

```ts
const mcpSearch = tool({
  name: "mcp_search",
  description: "Proxy a search request to an MCP server",
  parameters: {
    type: "object",
    properties: { query: { type: "string" } },
    required: ["query"],
  },
  execute: async ({ query }) => {
    const r = await fetch("http://localhost:4000/mcp/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
    });
    if (!r.ok) throw new Error(`MCP failed: ${r.status}`);
    return await r.json();
  },
});
voiceAgent.tools = [...(voiceAgent.tools ?? []), mcpSearch];
```

> Notes:
> - Use your server as the MCP relay if the MCP service isn’t browser-accessible or needs auth.
> - The SDK also provides helpers to map MCP tool schemas into function tools; see the API for MCP utilities in the Agents docs.

### 4.3 Hooks & Events (client-side control)

```ts
session.on("tool_call", (call) => {
  // Inspect/authorize/edit args before execution
  console.log("Tool requested:", call.name, call.args);
});

session.on("tool_result", (res) => {
  console.log("Tool result:", res);
});

session.on("response", (msg) => {
  console.log("Model said:", msg.text);
});

session.on("transcript", (delta) => {
  console.log("User said:", delta);
});
```

---

## 5) Example Tool: **Camera Capture** (with user permission)

```ts
import { tool } from "@openai/agents/realtime";

export const captureCamera = tool({
  name: "capture_camera",
  description: "Capture a single PNG frame from the user's camera",
  parameters: { type: "object", properties: {} },
  execute: async () => {
    // Request permission; browser shows a prompt
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    const track = stream.getVideoTracks()[0];
    const imageCapture = new ImageCapture(track);
    const bitmap = await imageCapture.grabFrame();

    // Convert to PNG Data URL
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0);
    const dataUrl = canvas.toDataURL("image/png");

    // Stop the track; keep permissions for future if desired
    track.stop();

    return { image: dataUrl, width: bitmap.width, height: bitmap.height };
  },
});
voiceAgent.tools = [...(voiceAgent.tools ?? []), captureCamera];
```

**Security/UX**:
- Browsers gate `getUserMedia` behind a user permission prompt.
- Clearly inform the user when capturing images; consider a flashing UI indicator.
- Avoid sending raw images to your server unless necessary; if you do, secure transport and redact PII.

---

## 6) Server: Mint **Ephemeral** Session Keys

> Backend-only. Do **not** expose your long-lived API key in the browser.

```ts
// server.ts (OpenAI)
import express from "express";
import fetch from "node-fetch";

const app = express();

app.post("/realtime/session", async (_req, res) => {
  const r = await fetch("https://api.openai.com/v1/realtime/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY!}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-realtime-preview-2024-12-17",
      voice: "verse",
      modalities: ["audio", "text"],
    }),
  });
  const json = await r.json();
  res.json({ ephemeralKey: json?.client_secret?.value });
});

app.listen(3000);
```

### Azure OpenAI (WebRTC URLs & API version)

```ts
// server-azure.ts
import express from "express";
import fetch from "node-fetch";

const app = express();

const SESSIONS_URL =
  `https://${process.env.AOAI_RESOURCE}.openai.azure.com/openai/realtimeapi/sessions?api-version=2025-04-01-preview`;
// WebRTC peer URL is region-based, e.g. "https://eastus2.realtimeapi-preview.ai.azure.com/v1/realtimertc"

app.post("/realtime/session", async (_req, res) => {
  const r = await fetch(SESSIONS_URL, {
    method: "POST",
    headers: {
      "api-key": process.env.AOAI_KEY!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.AOAI_DEPLOYMENT, // e.g., gpt-4o-realtime-preview
      voice: "verse",
    }),
  });
  const json = await r.json();
  res.json({ ephemeralKey: json?.client_secret?.value });
});

app.listen(3000);
```

> Azure notes (as of Sep 2025): Realtime supported regions include `eastus2` and `swedencentral`. Use API version `2025-04-01-preview` in the sessions URL. The WebRTC URL must match your region.

---

## 7) Session Configuration & Events (advanced)

After `connect`, you can update the session using `session.update({ ... })`. Common fields (see Realtime docs for full list):

- `instructions`: system prompt for the session
- `voice`: e.g., `"alloy"`, `"verse"`
- `input_audio_transcription`: `{ model: "whisper-1" }` (opt-in)
- `turn_detection`: `{ type: "server_vad" | "semantic_vad" | "none", ... }`
- `tools`: supply/override tools available to the model
- `modalities`: `["audio","text","vision"]` (where supported)

You can also create **out-of-band responses** that don’t affect the main conversation by sending a `response.create` with `conversation: "none"` (useful for parallel asks or UI-only checks).

---

## 8) MCP Integration Patterns

MCP (Model Context Protocol) standardizes how models access external tools and data. With the Agents SDK:

- **Map MCP tools to function tools**: convert MCP tool schema ➜ `tool({...})` in the browser or server, then relay over HTTP/WS.
- **Realtime session MCP servers**: In some environments, you can configure a remote MCP server as part of the session (server manages tool calls automatically). When available, include server URL in the session configuration and the API will surface MCP tool calls as normal tool invocations in the SDK.

**Security**: For enterprise MCP servers, handle auth tokens server-side and issue **scoped** credentials or signed requests to the browser proxy tool.

---

## 9) Error Handling & Resilience

- **Tool failures**: Throwing in `execute` maps to a `ToolCallError` (visible in traces). Consider wrapping with retries/backoffs.
- **Interruptions**: Use session events to stop TTS playback if the user starts speaking; re-queue a shorter response.
- **Network**: Reconnect on transient WebRTC failures; expose a manual “Reconnect” UI.
- **Privacy**: Make all audio/video capture explicit and revocable; provide a mute and camera-off control.

---

## 10) Minimal Browser App Skeleton

```ts
// app.ts
import { RealtimeAgent, RealtimeSession, tool } from "@openai/agents/realtime";

const agent = new RealtimeAgent({
  name: "Assistant",
  instructions: "Short, friendly, tool-using voice agent.",
});

const session = new RealtimeSession(agent, {
  turnDetection: { type: "server_vad" },
});

const captureCamera = tool({
  name: "capture_camera",
  description: "Capture one frame from the user's camera.",
  parameters: { type: "object", properties: {} },
  execute: async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    const track = stream.getVideoTracks()[0];
    const img = new ImageCapture(track);
    const bmp = await img.grabFrame();
    const canvas = document.createElement("canvas");
    canvas.width = bmp.width; canvas.height = bmp.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bmp, 0, 0);
    const png = canvas.toDataURL("image/png");
    track.stop();
    return { image: png };
  },
});

agent.tools = [captureCamera];

export async function start() {
  const { ephemeralKey } = await (await fetch("/realtime/session", { method: "POST" })).json();
  await session.connect({ apiKey: ephemeralKey });
  await session.say("Hi there! What would you like to do?");
}

export function stop() {
  session.disconnect();
}

// Optional UI bindings
session.on("response", (msg) => console.log("Agent:", msg.text));
session.on("transcript", (t) => console.log("You:", t));
session.on("tool_call", (c) => console.log("Tool:", c.name, c.args));
```

---

## 11) Security Checklist

- ✅ Ephemeral sessions only in the browser (server mints, 1-minute validity typical)  
- ✅ HTTPS only; CSRF-protect your `/realtime/session` route  
- ✅ Principle of least privilege for MCP/backends; short-lived or signed tokens  
- ✅ Clear UI affordances for mic/camera; easy on/off toggles  
- ✅ Handle **interruptions** to avoid talking over the user

---

## 12) Azure OpenAI Quick Facts (WebRTC)

- **Sessions URL**: `https://{resource}.openai.azure.com/openai/realtimeapi/sessions?api-version=2025-04-01-preview`  
- **WebRTC URL**: `https://{region}.realtimeapi-preview.ai.azure.com/v1/realtimertc` (`eastus2`, `swedencentral`)  
- **Models** (examples): `gpt-4o-mini-realtime-preview` (2024-12-17), `gpt-4o-realtime-preview` (2024-12-17), `gpt-realtime` (2025-08-28)  
- **Recommended**: WebRTC over WebSocket for low-latency audio

---

## 13) Appendix — Glossary

- **Agent**: Model+instructions+tools definition.  
- **Tool**: Function the model can call with JSON args.  
- **Handoff**: Tool-like mechanism to route a query to another agent.  
- **Guardrails**: Input/output validation & tripwires.  
- **Realtime Session**: WebRTC + data channel bridge between browser and model for audio+events.  
- **MCP**: Open protocol for exposing tools/data to models; can be proxied via browser server or configured per-session when supported.

V
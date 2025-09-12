
# Camera-Enabled Realtime Voice Agents in the Browser
**Technical guidance for using the OpenAI TypeScript Agents SDK (`@openai/agents`) in a web app that can control the browser camera and provide image captures to a Realtime model over WebRTC.**  
Audience: Frontend engineers building voice-first apps that sometimes need vision (camera) input.

---

## Table of Contents
1. Overview & Architecture
2. Setup & Installation
3. Server: Minting Ephemeral Realtime Session Keys
4. Browser: Realtime Agent & Session (WebRTC)
5. Strategy A — **Model-initiated capture** via a Tool (recommended)
6. Strategy B — **User-initiated capture** pushed into the conversation
7. Strategy C — **Continuous or periodic capture** (advanced)
8. Security, Privacy, and UX Considerations
9. Performance & Quality Tips
10. Troubleshooting
11. Appendix: Minimal Vite + Express wiring

---

## 1) Overview & Architecture

```
Browser (TS/React)                   Backend (Node)
------------------                  ----------------
MediaDevices.getUserMedia()  <--->  /realtime/session (mints ephemeral key)
RealtimeSession (WebRTC)      <--->  OpenAI Realtime API (WebRTC SDP)
  - mic track
  - remote audio stream
  - data channel events (tool calls, transcripts, usage)
  - camera capture tool(s)

Agent logic:
- Tools: capture_camera, capture_and_analyze, request_camera
- ToolChoice: 'auto' (model decides when to call)
- Handoffs / MCP tools (optional)
```

Key points:
- The Realtime session holds **server-side context** for the life of the session.
- Camera access is always **user-permissioned** in the browser.
- The **model requests captures** via tool-calls; your tool implementation grabs a frame and returns it (e.g., a PNG data URL) for the model to use.
- You can also **push captures** into the conversation at user request, or run **periodic** capture loops with safeguards.

---

## 2) Setup & Installation

```bash
npm i @openai/agents zod
# dev server/router (optional)
npm i -D express cross-fetch
```

SDK surface used here:
- `@openai/agents/realtime`: `RealtimeAgent`, `RealtimeSession`, `tool`
- `@openai/agents`: (for non-realtime agents/tools/handoffs if needed)

---

## 3) Server: Minting Ephemeral Realtime Session Keys

> Never put your long-lived API key in the browser. The backend mints a short-lived ephemeral key per session.

```ts
// server/realtime-session.ts
import express from "express";
import fetch from "node-fetch";

const app = express();
app.use(express.json());

app.post("/realtime/session", async (_req, res) => {
  const r = await fetch("https://api.openai.com/v1/realtime/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY!}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-realtime-preview-2024-12-17", // or "gpt-realtime"
      voice: "verse",
      modalities: ["audio","text","vision"],        // vision optional; you will pass images via tool results
    }),
  });

  const json = await r.json();
  if (!r.ok) {
    console.error("Failed to mint session:", r.status, json);
    return res.status(500).json({ error: "Failed to mint realtime session" });
  }
  res.json({ ephemeralKey: json?.client_secret?.value });
});

app.listen(3000, () => console.log("Server listening on :3000"));
```

---

## 4) Browser: Realtime Agent & Session (WebRTC)

```ts
// src/agent/realtime.ts
import { RealtimeAgent, RealtimeSession } from "@openai/agents/realtime";

export const agent = new RealtimeAgent({
  name: "Camera Assistant",
  instructions: [
    "You are a voice assistant with optional vision.",
    "If an image would help, call the capture tool to request a camera snapshot.",
    "Be explicit about *why* you need a capture, and what to look for."
  ].join(" "),
  // tools added later below (capture, etc.)
});

export const session = new RealtimeSession(agent, {
  turnDetection: { type: "server_vad" }, // natural, hands-free
});

export async function connectRealtime() {
  // 1) get mic
  const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
  for (const t of mic.getAudioTracks()) session.pc.addTrack(t, mic);

  // 2) mint ephemeral key
  const r = await fetch("/realtime/session", { method: "POST" });
  const { ephemeralKey } = await r.json();

  // 3) connect (SDK will perform SDP offer/answer with the Realtime API)
  await session.connect({ apiKey: ephemeralKey });

  // 4) Optional: transcribe user speech
  await session.update({
    input_audio_transcription: { model: "whisper-1" },
  });

  await session.say("Camera-ready voice agent connected.");
}

// Hooks for UI
session.on("transcript", (t) => console.log("USER:", t));
session.on("response",   (r) => console.log("ASSISTANT:", r.text));
session.on("response.completed", (evt) => console.log("USAGE:", evt?.response?.usage));
session.on("tool_call",  (call) => console.log("TOOL CALL:", call.name, call.args));
session.on("tool_result",(res)  => console.log("TOOL RESULT:", res));
```

---

## 5) Strategy A — Model‑initiated capture via a **Tool** (recommended)

The most natural UX is to let the assistant **ask for a photo** when it needs one. We expose a tool called by the model; the tool performs the capture and returns an image.

### 5.1 Implement the tool

```ts
// src/tools/capture_camera.ts
import { tool } from "@openai/agents/realtime";

let cachedStream: MediaStream | null = null;

async function ensureVideoStream(): Promise<MediaStream> {
  if (cachedStream && cachedStream.getVideoTracks().some(t => t.readyState === "live")) {
    return cachedStream;
  }
  cachedStream = await navigator.mediaDevices.getUserMedia({ video: true });
  return cachedStream;
}

export const captureCamera = tool({
  name: "capture_camera",
  description: "Capture a single PNG frame from the user's camera",
  parameters: {
    type: "object",
    properties: {
      width:  { type: "number", description: "preferred width in pixels",  default: 640 },
      height: { type: "number", description: "preferred height in pixels", default: 480 },
      prompt: { type: "string", description: "optional note about what to focus on" }
    }
  },
  // Runs in the browser when the model calls it
  execute: async ({ width = 640, height = 480 }) => {
    const stream = await ensureVideoStream();
    const track = stream.getVideoTracks()[0];

    // Use ImageCapture if available for less latency; otherwise canvas drawImage
    let bitmap: ImageBitmap;
    if ("ImageCapture" in window) {
      // @ts-ignore
      const ic = new ImageCapture(track);
      bitmap = await ic.grabFrame();
    } else {
      // fallback: create video element and capture a frame
      const video = document.createElement("video");
      video.srcObject = stream;
      await video.play();
      await new Promise(r => setTimeout(r, 60)); // small warm-up
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth; canvas.height = video.videoHeight;
      canvas.getContext("2d")!.drawImage(video, 0, 0);
      bitmap = await createImageBitmap(canvas);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/png");

    // Optional: stop track if you only want a single-shot permission model
    // track.stop();

    // Return URL string or a small object — the model will use this as vision input
    return { image: dataUrl, width, height };
  },
});
```

### 5.2 Attach the tool to the agent

```ts
// src/agent/with-tools.ts
import { agent } from "./realtime";
import { captureCamera } from "../tools/capture_camera";

agent.tools = [captureCamera];
agent.toolChoice = "auto"; // let the model decide when to call it
```

### 5.3 Make it discoverable in the prompt
Add a couple lines to your agent instructions so the model knows it can ask for photos:
- “When visual context would help (e.g., ‘what’s on this label?’), call `capture_camera` and describe what you need (region, focus, distance).”
- “If the user declines camera, proceed without images.”

> **Flow**: **User speaks** → VAD detects end → model may call `capture_camera` → browser performs capture → **tool result** (image) returned → model generates a vision-informed response.

---

## 6) Strategy B — User‑initiated capture pushed into the conversation

Sometimes the user taps a **camera button** to share a picture proactively.

```ts
// src/ux/push-capture.ts
import { session } from "../agent/realtime";

export async function pushOneCapture() {
  // Do a direct capture similar to the tool above
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
  const track = stream.getVideoTracks()[0];
  // @ts-ignore
  const ic = new ImageCapture(track);
  const bmp = await ic.grabFrame();
  const canvas = document.createElement("canvas");
  canvas.width = bmp.width; canvas.height = bmp.height;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0);
  const png = canvas.toDataURL("image/png");
  track.stop();

  // Tell the session we’re inserting an image content item
  await session.addItem({
    type: "input_image",              // SDK will convert to the right event
    image: png,                       // data URL
    metadata: { source: "user_push" } // optional
  });

  // Ask the assistant to respond using the new image
  await session.respond("Analyze the last image and describe key details.");
}
```

This keeps the initiative with the user. The image becomes part of the **server-held conversation** and can be referenced in the next turn.

---

## 7) Strategy C — Continuous or periodic capture (advanced)

For kiosk or hands-free scenarios:
- Keep the video track open (after one-time permission).
- Trigger `capture_camera` **periodically** (e.g., every N seconds) or **conditionally** (e.g., after a hotword or on user command).
- Strongly indicate recording state (LED, on-screen badge); throttle image size/interval to control bandwidth and cost.
- Consider **region-of-interest** cropping before sending the full frame.

Example throttle wrapper:

```ts
let lastCapture = 0;
async function captureThrottled(minIntervalMs = 3000) {
  const now = Date.now();
  if (now - lastCapture < minIntervalMs) return null;
  lastCapture = now;
  // call the same capture code as Strategy A
  // return { image: dataUrl, width, height };
}
```

---

## 8) Security, Privacy, and UX Considerations

- **Explicit permission**: rely on `getUserMedia` prompts, and show visible camera status (icon/LED overlay).
- **User control**: camera toggle (on/off), one‑shot vs persistent permission, and a clear stop button.
- **Minimize exposure**: downscale frames; redact faces/PII client‑side if not necessary for the task.
- **Data handling**: avoid storing raw images; if needed, encrypt in transit and at rest; follow org policy.
- **Tool policies**: gate the `capture_camera` tool; only allow it after the user has opted into camera features.
- **Auditability**: keep a small transcript log indicating when captures occurred (timestamps, purpose).

---

## 9) Performance & Quality Tips

- Prefer **`ImageCapture.grabFrame()`** when available — it’s usually faster and avoids layout/paint overhead.
- Downscale to a sensible **max dimension** (e.g., 640–1024 px width) before sending.
- If you need text (labels, receipts), consider a **sharper** resize with no heavy compression (PNG or high-quality JPEG). 
- For repeated captures, **reuse** the video track and avoid re-prompting the permission dialog.
- Use **server VAD** to reduce spurious turns while the camera tool runs.
- Consider sending a **short description** alongside the image (“this is the back label”), which improves model grounding.

---

## 10) Troubleshooting

- **`setRemoteDescription` fails (“Expect line: v=”)**: you likely posted your SDP to the wrong URL or with the wrong headers. Use `POST https://api.openai.com/v1/realtime?model=...` with `Content-Type: application/sdp` and `Accept: application/sdp`. Send the **raw** `offer.sdp` (not JSON).
- **No tool calls**: ensure `agent.toolChoice = "auto"` and your prompt mentions the tool. Check `session.on("tool_call", ...)` logs.
- **No transcripts**: call `session.update({ input_audio_transcription: { model: "whisper-1" }})` after connect.
- **Permission errors**: user denied camera; handle gracefully and continue voice-only.
- **High bandwidth**: downscale frames and/or reduce capture frequency.
- **Token usage surprises**: you’ll only get authoritative counts on `response.completed`; silence is often cached efficiently, but avoid unnecessary captures.

---

## 11) Appendix: Minimal Vite + Express wiring

**Express** (server):
```ts
// server/index.ts
import express from "express";
import path from "path";
import "./realtime-session"; // mounts /realtime/session

const app = express();
app.use(express.static(path.resolve(__dirname, "../dist")));
app.listen(5173, () => console.log("Web app on http://localhost:5173"));
```

**Client bootstrap**:
```ts
// src/main.ts
import { connectRealtime } from "./agent/realtime";
import "./style.css";

document.getElementById("start")!.addEventListener("click", () => connectRealtime());
```

**HTML**:
```html
<!-- index.html -->
<button id="start">Start Voice Agent</button>
<button id="snap">Snap Photo (User Push)</button>
<script type="module" src="/src/main.ts"></script>
```

**Wire the buttons**:
```ts
// src/main.ts (continued)
import { pushOneCapture } from "./ux/push-capture";
document.getElementById("snap")!.addEventListener("click", () => pushOneCapture());
```

---

## Final Notes
- Strategy **A (model-initiated capture)** provides the most natural agent UX: the assistant asks for visual context when it truly needs it.
- Strategy **B (user push)** is great when users already intend to show something.
- Strategy **C (periodic)** fits kiosk/monitoring, but requires strict privacy and throttling controls.

With these patterns, your **voice-first** app can add **vision on demand**, with a clean separation between **model intent** (tool call) and **browser capability** (camera capture & return).

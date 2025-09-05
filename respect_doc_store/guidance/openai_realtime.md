Here’s a ready-to-drop-in **Markdown** guide you can add to your repo. It shows how to demo OpenAI’s newest **Realtime** capabilities using the **Responses API** from a **Flask** backend (no browser-side OpenAI calls), with **SSE streaming**, optional **audio output**, and **tool calling** wired into a simple agent loop. I also include a tiny Vite/React consumer for your existing frontend and concrete deployment tips.

---

# Realtime (via Responses API) Demo — Flask + Vite/React

> This guide implements a backend-driven, streaming demo using OpenAI’s **Responses API** with **server-sent events (SSE)** and shows how to handle **tool calls** mid-stream. It also covers options for **audio output** and compares streaming transports (SSE vs WebSocket) with recommendations.

* OpenAI docs: quickstart + streaming overview (SSE & Realtime) ([OpenAI Platform][1])
* Event taxonomy for streaming Responses (e.g., `response.output_text.delta`, tool-call argument deltas) ([OpenAI Platform][2])
* Latest Realtime model & capabilities background (context for when to prefer WebRTC/WebSocket) ([OpenAI][3])
* Python SDK (modern `openai` package and `Responses` interface) ([GitHub][4])

---

## Table of Contents

1. [Architecture](#architecture)
2. [Prerequisites](#prerequisites)
3. [Environment & App Skeleton](#environment--app-skeleton)
4. [Flask Backend: Text Streaming via SSE](#flask-backend-text-streaming-via-sse)
5. [Tool Calling with a Realtime Agent Loop](#tool-calling-with-a-realtime-agent-loop)
6. [Optional: Audio Output Streaming](#optional-audio-output-streaming)
7. [Minimal Vite/React Frontend](#minimal-vitereact-frontend)
8. [Streaming Options & Recommendations](#streaming-options--recommendations)
9. [Observability & Debugging Tips](#observability--debugging-tips)
10. [Security & Deployment Notes](#security--deployment-notes)

---

## Architecture

* **Browser (Vite/React)** connects to **Flask** via:

  * `POST /api/realtime/stream` → returns `text/event-stream` (SSE) for incremental tokens.
  * Optional endpoints for **audio** output chunks.
* **Flask** calls **OpenAI Responses API** using Python SDK and **streams** deltas (`response.output_text.delta`, etc.) back to the browser. It also:

  * Detects **tool calls** during the stream (function-call arguments arrive as deltas) and runs Python functions server-side, then **feeds results back** to the model to continue the same response.
* **No API keys in the browser.** All OpenAI traffic is server-side.

> Why Responses API? It gives you unified streaming, multi-modal I/O, and native tool calling. Use SSE for token streaming; when you need **full-duplex low-latency audio** or phone/SIP, consider the dedicated **Realtime API** over WebRTC/WebSocket. ([OpenAI Platform][1], [OpenAI][3])

---

## Prerequisites

* Python 3.10+
* Node 18+ (for your Vite dev server)
* OpenAI Python SDK (`openai>=1.x`)
* Flask 2.3+, `flask-cors` (optional if you serve frontend on a separate port)

```bash
pip install openai flask flask-cors
```

> The current Python SDK exposes `client.responses.create(...)` and `client.responses.stream(...)`. See the official repository for up-to-date method names and examples. ([GitHub][4])

---

## Environment & App Skeleton

**`.env` (backend)**

```
OPENAI_API_KEY=sk-...
```

**`server/app.py`**

```python
import os, json, time
from flask import Flask, Response, request, stream_with_context
from openai import OpenAI

app = Flask(__name__)
client = OpenAI(api_key=os.environ.get("OPENAI_API_KEY"))

# Utility: SSE formatting
def sse(event=None, data=None):
    # event: optional named event, data: any JSON-serializable object/string
    out = ""
    if event:
        out += f"event: {event}\n"
    if data is not None:
        if not isinstance(data, str):
            data = json.dumps(data, ensure_ascii=False)
        # split by newlines per SSE framing
        for line in data.splitlines():
            out += f"data: {line}\n"
    out += "\n"
    return out

@app.get("/healthz")
def healthz():
    return {"ok": True}
```

---

## Flask Backend: Text Streaming via SSE

This endpoint accepts `{ "text": "..." }` and streams model tokens as they arrive. It demonstrates the **Responses API** streaming flow and surfaces raw event types so you can build richer UIs.

```python
@app.post("/api/realtime/stream")
def stream_response():
    payload = request.get_json(silent=True) or {}
    user_text = payload.get("text", "").strip() or "Say hello and stream it."

    # Build the input in Responses-format (role + content parts)
    input_items = [
        {
            "role": "user",
            "content": [
                {"type": "input_text", "text": user_text}
            ],
        }
    ]

    def generate():
        # Headers to help proxies not buffer SSE
        yield sse(event="meta", data={"started": True, "ts": time.time()})

        # Stream from OpenAI Responses API
        # NOTE: 'model' choice: GPT-4o is a good default for text.
        # See docs for available models and capabilities. :contentReference[oaicite:6]{index=6}
        with client.responses.stream(
            model="gpt-4o",
            input=input_items,
            # optional: provide instructions for the agent
            instructions=(
                "You are a concise, friendly assistant. "
                "Stream your answer as it is generated."
            ),
        ) as stream:
            # Accumulators for any function-call argument deltas (see next section)
            tool_args_by_call = {}

            for event in stream:
                etype = getattr(event, "type", None)

                # Text token delta events
                if etype == "response.output_text.delta":
                    yield sse(data={"type": etype, "delta": event.delta})

                # Tool-calling (function call) argument deltas
                elif etype == "response.function_call.arguments.delta":
                    call_id = event.item_id  # the tool call being built
                    tool_args_by_call.setdefault(call_id, "")
                    tool_args_by_call[call_id] += event.delta

                # Tool call is *fully* specified (args complete) — handled in next section
                elif etype == "response.function_call.arguments.done":
                    # We'll just surface that a tool call is ready;
                    # the tool loop below will read from tool_args_by_call
                    yield sse(data={"type": etype, "call_id": event.item_id})

                # Any other events can be forwarded for debugging/UX
                elif etype in (
                    "response.created",
                    "response.completed",
                    "response.error",
                ):
                    yield sse(event="info", data={"type": etype})

                # Keepalives (helpful for Heroku/NGINX)
                else:
                    # Ignore or forward as needed
                    pass

            # When the stream finishes, you can access the final structured object
            final = stream.get_final_response()
            yield sse(event="done", data=final.model_dump())

    # Important: disable proxy buffering for SSE
    headers = {
        "Cache-Control": "no-cache, no-transform",
        "Content-Type": "text/event-stream",
        "X-Accel-Buffering": "no",
        "Connection": "keep-alive",
    }
    return Response(stream_with_context(generate()), headers=headers)
```

**Notes**

* The Responses API emits a series of **server-sent events** while `stream=True` is active. Text arrives as `response.output_text.delta` events; tool-call arguments arrive as `response.function_call.arguments.delta` and are finalized by a corresponding `...arguments.done`. See the event reference. ([OpenAI Platform][2])
* For long streams behind proxies, emit periodic keepalive comments (or small `meta` events).

---

## Tool Calling with a Realtime Agent Loop

Below we extend the **same streaming** call to support **server-side tools**. The model will decide to call a tool (by emitting function-call events), we’ll **run** the Python function, then **send the tool result back into the same in-flight response** so the model can continue (or conclude) its answer.

### 1) Define Python Tools

For a demo, we’ll register a simple “weather” pseudo-tool:

```python
# server/tools.py
import datetime as _dt

def get_current_weather(city: str, units: str = "f"):
    # This can call a real API; here we'll stub deterministic output.
    if not city:
        raise ValueError("city is required")
    now = _dt.datetime.now(_dt.timezone.utc).isoformat()
    temp = 72 if units.lower().startswith("f") else 22
    return {"city": city, "units": units, "observed_at": now, "temp": temp}
```

### 2) Advertise Tools to the Model

In Responses, **tools** are declared with **JSON Schema** parameters. The model chooses if/when to call them.

```python
TOOL_SPEC = [
    {
        "type": "function",
        "name": "get_current_weather",
        "description": "Get the current temperature for a city.",
        "parameters": {
            "type": "object",
            "properties": {
                "city": {"type": "string"},
                "units": {"type": "string", "enum": ["f", "c"]},
            },
            "required": ["city"],
            "additionalProperties": False,
        },
    }
]
```

### 3) Wire the Tool Loop into the SSE Stream

We extend the earlier endpoint to:

* accumulate `...arguments.delta` → JSON args
* when `...arguments.done` fires, **invoke** the Python tool
* **send the tool output back** to the in-flight stream so the model can continue generating

```python
from tools import get_current_weather

@app.post("/api/realtime/with-tools")
def stream_with_tools():
    payload = request.get_json(silent=True) or {}
    user_text = payload.get("text", "").strip() or "What's the weather in Boulder?"

    input_items = [
        {
            "role": "user",
            "content": [{"type": "input_text", "text": user_text}],
        }
    ]

    def generate():
        yield sse(event="meta", data={"started": True})

        tool_args_by_call = {}
        tool_name_by_call = {}

        with client.responses.stream(
            model="gpt-4o",
            input=input_items,
            tools=TOOL_SPEC,
            instructions=(
                "You can call tools when needed. If you call get_current_weather, "
                "use city names written by the user."
            ),
        ) as stream:

            for event in stream:
                etype = getattr(event, "type", None)

                # When the model decides which tool to call (some SDKs surface a 'started' or 'created' event)
                if etype == "response.function_call.started":
                    tool_name_by_call[event.item_id] = event.name

                elif etype == "response.function_call.arguments.delta":
                    tool_args_by_call.setdefault(event.item_id, "")
                    tool_args_by_call[event.item_id] += event.delta

                elif etype == "response.function_call.arguments.done":
                    call_id = event.item_id
                    tool_name = tool_name_by_call.get(call_id, event.name)

                    # Parse arguments
                    raw = tool_args_by_call.pop(call_id, "{}")
                    try:
                        args = json.loads(raw or "{}")
                    except Exception:
                        args = {}

                    # Execute the Python tool
                    try:
                        if tool_name == "get_current_weather":
                            result = get_current_weather(**args)
                        else:
                            result = {"error": f"Unknown tool {tool_name}"}
                    except Exception as ex:
                        result = {"error": str(ex)}

                    # SEND TOOL OUTPUT BACK INTO THE STREAM:
                    # The Python SDK exposes 'stream.input(...)' to feed tool outputs mid-flight.
                    # The exact envelope is handled by the SDK; we pass tool_call_id + output text/JSON.
                    stream.input(
                        {
                            "type": "tool_output",
                            "tool_call_id": call_id,
                            "output": json.dumps(result),
                        }
                    )

                elif etype == "response.output_text.delta":
                    yield sse(data={"type": etype, "delta": event.delta})

                elif etype in ("response.completed", "response.error"):
                    yield sse(event="info", data={"type": etype})

            final = stream.get_final_response()
            yield sse(event="done", data=final.model_dump())

    headers = {
        "Cache-Control": "no-cache",
        "Content-Type": "text/event-stream",
        "X-Accel-Buffering": "no",
    }
    return Response(stream_with_context(generate()), headers=headers)
```

> The Responses streaming **server-sent event** types make tool loops straightforward: parse the **arguments deltas**, run your function, then **submit the tool output** back into the live stream so the model can continue. See the streaming event reference for canonical event names and payload fields. ([OpenAI Platform][2])

> Prefer **Responses API** for this pattern. When you truly need **bidirectional audio** (interruptions, barge-in, SIP), move to the **Realtime API** over WebRTC/WebSocket; the model and tool behavior remain conceptually similar. ([OpenAI][3])

---

## Optional: Audio Output Streaming

You can ask the model to synthesize audio while also producing text. In Responses, request audio by adding **modalities** and **audio** output settings.

> Voice names and audio improvements are documented in the latest Realtime updates; Responses exposes audio output chunks as streaming events (e.g., output-audio deltas) you can base64-decode and play. Use Responses when you don’t need low-latency barge-in; otherwise use Realtime. ([OpenAI][3])

**Example (server side)**

```python
@app.post("/api/realtime/tts")
def stream_tts():
    payload = request.get_json(silent=True) or {}
    text = payload.get("text", "Hello from the Responses API with audio!")

    def generate():
        yield sse(event="meta", data={"started": True})

        with client.responses.stream(
            model="gpt-4o",  # use a model that supports audio output
            input=[{
                "role": "user",
                "content": [{"type": "input_text", "text": text}],
            }],
            modalities=["text", "audio"],
            audio={"voice": "marin", "format": "wav"},  # pick an available voice/format
        ) as stream:
            audio_chunks = []

            for event in stream:
                if event.type == "response.output_text.delta":
                    # surface caption text if desired
                    yield sse(event="text", data={"delta": event.delta})

                elif event.type in ("response.output_audio.delta", "response.audio.delta"):
                    # Base64-encoded audio frames
                    audio_chunks.append(event.delta)
                    yield sse(event="audio", data={"b64": event.delta})

                elif event.type == "response.completed":
                    break

            final = stream.get_final_response()
            yield sse(event="done", data=final.model_dump())

    return Response(stream_with_context(generate()), headers={
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "X-Accel-Buffering": "no",
    })
```

> Event names for audio output vary by SDK/Docs section; consult the **Responses streaming events** pages for the canonical names (look for `...output_text.delta` and audio delta counterparts). ([OpenAI Platform][2])

---

## Minimal Vite/React Frontend

Below is a tiny consumer for the `/api/realtime/stream` endpoint using the **SSE** API. This keeps all OpenAI traffic on the server.

```tsx
// src/components/RealtimeDemo.tsx
import React, { useState, useRef } from "react";

export default function RealtimeDemo() {
  const [input, setInput] = useState("Stream a short haiku about mountains.");
  const [output, setOutput] = useState("");
  const esRef = useRef<EventSource | null>(null);

  const start = async () => {
    setOutput("");
    // Kick off the SSE stream by first posting the prompt to the server
    const resp = await fetch("/api/realtime/stream", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({ text: input }),
    });

    const reader = resp.body?.getReader();
    if (!reader) return;

    // Parse SSE lines (works in modern browsers; for older use eventsource-polyfill)
    const decoder = new TextDecoder();
    let buf = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });

      let idx;
      while ((idx = buf.indexOf("\n\n")) >= 0) {
        const chunk = buf.slice(0, idx);
        buf = buf.slice(idx + 2);

        // Basic SSE frame parse
        const lines = chunk.split("\n");
        let event: string | null = null;
        let data: string[] = [];
        for (const l of lines) {
          if (l.startsWith("event:")) event = l.slice(6).trim();
          else if (l.startsWith("data:")) data.push(l.slice(5).trim());
        }
        const joined = data.join("\n");
        if (joined) {
          try {
            const payload = JSON.parse(joined);
            if (payload.type === "response.output_text.delta") {
              setOutput(prev => prev + payload.delta);
            }
          } catch {
            // ignore non-JSON keepalives
          }
        }
      }
    }
  };

  return (
    <div className="p-4">
      <textarea
        value={input}
        onChange={e => setInput(e.target.value)}
        className="w-full h-32 border p-2"
      />
      <button onClick={start} className="mt-2 px-3 py-1 border rounded">
        Stream
      </button>
      <pre className="mt-4 whitespace-pre-wrap">{output}</pre>
    </div>
  );
}
```

---

## Streaming Options & Recommendations

**1) SSE (Server-Sent Events)** — *Recommended for token & audio-frame downlink when the browser only needs to receive*

* **Pros:** Simple server code (Flask generators), well-supported, auto-reconnect, fits Responses API streaming model.
* **Cons:** Downlink only; if you also need to **upload** live audio or mid-turn inputs from the browser, you’ll open an additional POST channel.

**2) WebSocket** — *Use when you need bi-directional signaling from browser to your Flask app (e.g., barge-in, partial mic frames) but still want the server to call OpenAI*

* **Pros:** Full duplex between browser and Flask; you can still call OpenAI Responses from Python and forward events.
* **Cons:** More infra: Flask needs `flask-sock`/ASGI or gevent/eventlet.

**3) Realtime API (WebRTC/WebSocket) directly to OpenAI** — *For low-latency voice agents with barge-in and phone/SIP; your backend can broker auth & tools*

* **Pros:** Built for live voice; supports MCP tools and SIP; extremely low latency.
* **Cons:** More moving parts; if your goal is a backend-driven demo without browser SDKs, stick with **Responses + SSE** first. ([OpenAI][3])

> OpenAI’s quickstart specifically highlights **server-sent events** for streaming in web apps, reserving the Realtime API for interactive voice use cases. ([OpenAI Platform][1])

---

## Observability & Debugging Tips

* **Log event types** during development (e.g., `response.created`, `response.output_text.delta`, `response.function_call.arguments.delta`, `response.completed`) to verify flow. See the event reference for the full taxonomy. ([OpenAI Platform][2])
* **Backpressure:** SSE naturally dribbles tokens; keep payloads small per event.
* **Keepalives:** Emit a heartbeat comment or small `meta` event every 15–30s to prevent proxy idle timeouts.
* **Tool errors:** Wrap tool calls in `try/except` and send a structured error back to the model so it can recover gracefully.

---

## Security & Deployment Notes

* **Never** expose `OPENAI_API_KEY` to the browser; calls stay in Flask.
* Set `Cache-Control: no-cache, no-transform` and `X-Accel-Buffering: no` for SSE through NGINX.
* Use an async worker (`gunicorn -k gevent -w 1`) or a server that supports streaming well.
* Rate limit endpoints and validate inputs.
* Log **only** what you need (avoid storing sensitive prompts/outputs in plaintext).

---

## Appendix: Using the OpenAI Agents SDK (Optional)

If you prefer less boilerplate, the **Agents SDK** can run the agent loop and stream events (including tool calls) while still letting your Flask endpoint surface SSE to the browser. It sits on top of the **Responses API**, so it’s compatible with the patterns above. ([OpenAI Platform][5])

---

### References

* Developer quickstart (SSE & Realtime positioning): *“Use server-sent events to stream model responses… or the Realtime API for interactive voice.”* ([OpenAI Platform][1])
* Responses streaming event taxonomy (e.g., `response.output_text.delta`, function-call argument deltas): ([OpenAI Platform][2])
* Realtime GA & voice features context (when to prefer Realtime/WebRTC): ([OpenAI][3])
* OpenAI Python SDK (modern `responses` interface): ([GitHub][4])

---

## What to try next

* Add a second tool (e.g., **search** or **calendar**) and show multiple parallel tool calls.
* Stream **audio output** to an `<audio>` element in React by base64-decoding WAV chunks into a `MediaSource`.
* If you need barge-in/interruptibility, prototype the **Realtime API** and keep your Flask server as a **signaling + tool** broker. ([OpenAI][3])

---

If you want, I can tailor this to your exact Flask project layout (blueprints, auth, dev/prod configs) or add a React `<AudioPlayer>` that consumes the streamed audio frames.

[1]: https://platform.openai.com/docs/quickstart/get-up-and-running-with-the-openai-api?utm_source=chatgpt.com "Developer quickstart - OpenAI API"
[2]: https://platform.openai.com/docs/api-reference/realtime-server-events/response-function-call-arguments-delta?utm_source=chatgpt.com "API Reference"
[3]: https://openai.com/index/introducing-gpt-realtime/?utm_source=chatgpt.com "Introducing gpt-realtime and Realtime API updates for ..."
[4]: https://github.com/openai/openai-python?utm_source=chatgpt.com "The official Python library for the OpenAI API"
[5]: https://platform.openai.com/docs/guides/agents-sdk?utm_source=chatgpt.com "OpenAI Agents SDK"

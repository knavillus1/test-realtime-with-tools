# Addendum — Voice Selection & Stylistic Control (Responses API + Realtime)

This addendum focuses on **how to pick a voice** and **how to control delivery style** (tone, pace, formatting) when generating audio with OpenAI models from a Flask backend using the **Responses API**. It also calls out when to prefer the **Realtime API** and what parameters differ.

> TL;DR
>
> * Choose a **voice** via the `audio.voice` field (e.g., `"marin"`, `"cedar"`, `"alloy"`).
> * Choose an **audio format** via `audio.format` (e.g., `"wav"`, `"mp3"`, `"pcm16"`).
> * Control **style** primarily with **instructions** (system/developer prompts) and **text formatting**; use `speed` only where supported to change **playback rate**, not prosody. ([OpenAI][1], [OpenAI Cookbook][2])

---

## 1) What voices are available?

* **Realtime API (voice-first)**: OpenAI announced **new voices** and continued improvements for production voice agents. **“Marin”** and **“Cedar”** are available in Realtime; existing voices have also been refreshed. ([OpenAI][1])
* **Preset catalog** (historically/common across APIs): documented sets have included names like **alloy**, **ash**, **ballad**, **coral**, **echo**, **sage**, **shimmer**, **verse**, and others. *Exact availability can vary by model/snapshot and may change over time.* When in doubt, check the **Platform docs / Playground** for your account & region. ([OpenAI Community][3])

> OpenAI’s March 20, 2025 audio update emphasizes **steerable TTS** (e.g., “speak like a sympathetic customer service agent”)—voices are **preset** and monitored for consistency; style is applied by instruction rather than arbitrary voice cloning. ([OpenAI][4])

### How to discover the current voices

* **Easiest**: open the **Playground → Audio** tab for your model and inspect the list of voices. (The web docs enumerate voices but change over time.) ([OpenAI][4])
* **Realtime sessions**: voice choice is part of session/config. Some SDKs/wrappers expose helpers to list voices; otherwise, rely on docs/Playground for the authoritative list. ([OpenAI][1])

---

## 2) Selecting a voice and format in the **Responses API**

Ask the model to produce audio by adding `modalities` and `audio` fields. Keep **all OpenAI calls in Flask** and stream to your React client via SSE (as in your base guide).

```python
# server/app_audio.py (excerpt)
from flask import Flask, request, Response, stream_with_context
from openai import OpenAI
import os, json, time

app = Flask(__name__)
client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

@app.post("/api/audio/stream")
def audio_stream():
    body = request.get_json(silent=True) or {}
    text = body.get("text", "Give me a one-sentence greeting for a live demo.")

    def sse(event=None, data=None):
        out = ""
        if event: out += f"event: {event}\n"
        if data is not None:
            if not isinstance(data, str): data = json.dumps(data, ensure_ascii=False)
            for line in data.splitlines():
                out += f"data: {line}\n"
        return out + "\n"

    def generate():
        yield sse("meta", {"started": True, "ts": time.time()})
        with client.responses.stream(
            # Use an audio-capable model. gpt-4o and the newer TTS-capable models support audio out.
            model="gpt-4o",
            input=[{
                "role": "user",
                "content": [{"type": "input_text", "text": text}],
            }],
            modalities=["text", "audio"],
            audio={
                # Pick any available voice for your account/model:
                "voice": "marin",         # e.g., "marin", "cedar", "alloy", "verse", ...
                "format": "wav",          # "wav", "mp3", "pcm16", etc (availability varies)
                # "speed": 1.0,           # See §4 — only honored by specific audio snapshots / Realtime
            },
            instructions=(
                "You are a warm, concise narrator. Speak clearly in short sentences."
            ),
        ) as stream:
            for event in stream:
                t = getattr(event, "type", None)
                if t == "response.output_text.delta":
                    # optional: live captions
                    yield sse("text", {"delta": event.delta})
                elif t in ("response.output_audio.delta", "response.audio.delta"):
                    # base64 audio frames
                    yield sse("audio", {"b64": event.delta})
                elif t in ("response.completed", "response.error"):
                    yield sse("info", {"type": t})
            final = stream.get_final_response()
            yield sse("done", final.model_dump())

    return Response(
        stream_with_context(generate()),
        headers={
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
```

> The **voice** is selected with `audio.voice`, and the **container/codec** with `audio.format`. Use whichever audio-capable model you’ve enabled (e.g., `gpt-4o` for audio out via Responses, or specialized TTS variants mentioned in the audio guide). ([OpenAI][4])

---

## 3) Style control: how to steer delivery

OpenAI emphasizes **instruction-based** steering for how the model *speaks*. Your most reliable controls are:

1. **System/Developer Instructions**

   * Define persona, pacing, and delivery explicitly.
   * Example: *“Speak with an upbeat, professional tone. Keep sentences under 12 words. Insert brief pauses between clauses.”*
   * The Realtime GA post shows the model can follow **fine-grained directions** like “speak quickly and professionally” or “speak empathetically in a French accent.” ([OpenAI][1])

2. **Text shaping** (what you ask it to say)

   * Shorter sentences → faster perceived tempo.
   * Add **line breaks**, **commas**, **ellipses**, and **em-dashes** to suggest pauses.
   * Use *stage directions* in brackets the model can follow, e.g., `[lower voice]`, `[smile]`, `[brief pause]`. (Treat these as instructions; SSML isn’t required and may not be interpreted as a standard.) ([OpenAI][4])

3. **Language & accent**

   * Ask explicitly: “Respond in Spanish with a Mexico City accent.” Realtime’s GA notes switching languages mid-sentence is supported. ([OpenAI][1])

4. **Sampling controls** (`temperature`, `top_p`, penalties)

   * These shape **word choice & variability**, not voice prosody. Use lower temperature for **script-read** consistency; higher for **creative** delivery. (General model behavior; not voice-specific.)

### Example: a compact “style contract”

```python
STYLE = (
  "VOICE & STYLE CONTRACT:\n"
  "• Tone: warm, professional, confident.\n"
  "• Pacing: brisk but not rushed; ~160 wpm.\n"
  "• Sentences: ≤ 12 words; avoid filler.\n"
  "• Pauses: short pause at commas; slightly longer at periods.\n"
  "• Diction: articulate consonants; avoid slang.\n"
  "If user asks for a different tone, smoothly adapt.\n"
)
```

Pass this in `instructions` to the Responses call. The model will try to adhere to it in both text and audio delivery. ([OpenAI][4])

---

## 4) The `speed` parameter vs. *true* “talk faster”

* Some audio-capable snapshots (especially in **Realtime**) expose a **`speed`** parameter that changes **playback rate**, not how the model composes speech. If you set `speed=1.25`, the audio plays faster, but the **prosody** (breathing, emphasis) won’t adapt intelligently. For natural “faster speech,” also adjust your **instructions** and **text** (shorter sentences, fewer pauses). ([OpenAI Cookbook][2])
* Community guidance (and SDK examples) often cite a range like **0.25–1.5×** for `speed` where supported; apply **between turns** (not mid-utterance). Treat this as **model/snapshot-dependent** and verify in your environment. ([OpenAI Community][5])

**Recommendation**
Use `speed` sparingly for subtle tweaks. Favor **instruction-led** prosody control for human-sounding results. For live, interruptible voice agents where barge-in matters, prefer **Realtime API**. ([OpenAI][1])

---

## 5) Picking the right **transport** for audio style work

* **Responses + SSE** (this demo): great for **server-driven** apps where the browser receives audio **downlink only** and you want predictable, simple infra.
* **Realtime API (WebRTC/WebSocket)**: best for **full-duplex voice** (mic input, barge-in), **finer voice controls**, and **lowest latency**. It’s the recommended path for production voice agents per GA announcement. You can still keep your Flask server as the **tool broker** and **auth gate**. ([OpenAI][1])

---

## 6) Practical patterns for consistent delivery

1. **Two-pass style guard**

   * First pass: ask the model to **summarize** its intended spoken text in bullets (not for playback).
   * Second pass: ask it to **rewrite** to your delivery constraints (SVO sentences, word limits, cadence), then render audio.
   * This reduces rambling and aligns phrasing to your style rules.

2. **Per-section persona shifts**

   * If you need **multiple voices** in one response (e.g., narrator + character), split your request into **segments** and set `audio.voice` per segment, or run **separate responses** for each segment and stitch client-side.

3. **Language tokens**

   * Encourage clarity by prepending segments with tags the model can follow (e.g., `[Spanish, formal]`, `[English, casual]`). This helps when switching languages mid-answer. ([OpenAI][1])

---

## 7) End-to-end examples

### A. “Polished presenter” (Marin, WAV)

```python
with client.responses.stream(
  model="gpt-4o",
  modalities=["text","audio"],
  audio={"voice":"marin","format":"wav"},
  instructions=(
    "You are a polished presenter. Tone: upbeat, professional.\n"
    "Keep sentences ≤ 12 words. Avoid filler. Brief pause after each sentence."
  ),
  input=[{"role":"user","content":[{"type":"input_text","text":"Explain our demo in 2 short sentences."}]}],
) as stream:
    ...
```

(Use Marin/Cedar in Realtime for the newest quality; Marin may be available for audio out in Responses depending on your account/model.) ([OpenAI][1])

### B. “Concise customer-service agent” (Alloy, MP3, slightly faster playback)

```python
with client.responses.stream(
  model="gpt-4o",
  modalities=["text","audio"],
  audio={"voice":"alloy","format":"mp3", "speed": 1.15},
  instructions=(
    "You are a friendly customer-service agent. Speak concisely, calm and clear. "
    "Use short sentences and actionable phrasing."
  ),
  input=[{"role":"user","content":[{"type":"input_text","text":"Payment failed—what can I do?"}]}],
) as stream:
    ...
```

(*Note:* `speed` acts on playback where supported; style still comes from your instructions and text.) ([OpenAI Cookbook][2], [OpenAI Community][5])

---

## 8) Troubleshooting & QA checklist

* **Voice not found / silent audio**: verify the **voice name** is valid for your **model/snapshot/region** (use Playground as ground truth). ([OpenAI][1])
* **Reads too slowly/quickly**: shorten/lengthen sentences and tweak `speed` where available; avoid long, clause-heavy phrasing. ([OpenAI Cookbook][2])
* **Monotone delivery**: add explicit **style instructions** (“vary pitch slightly; emphasize key nouns; avoid flat delivery”), and include **line breaks** to hint at phrasing. ([OpenAI][4])
* **Accent/language drift**: restate language/accent at the start of each turn or section; Realtime supports mid-sentence switches but re-grounding helps. ([OpenAI][1])

---

## 9) When to upgrade to **Realtime**

If you need **barge-in**, **latency-sensitive** conversations, **SIP calling**, or **remote MCP** integration with live tools, use the **Realtime API** and set session voice there. New voices (**Marin**, **Cedar**) and improved instruction-following are available and tuned for production agents. ([OpenAI][1])

---

### References

* **GA announcement** for Realtime (new voices *Marin*, *Cedar*, steerability & instruction following examples). ([OpenAI][1])
* **Audio models update** (steerable TTS; instruct *how* to speak; preset voices). ([OpenAI][4])
* **Realtime prompting guide** (note about `speed` = playback rate, not prosody). ([OpenAI Cookbook][2])
* **Community guidance on `speed` ranges / timing** (model-dependent). ([OpenAI Community][5])
* **Voice lists discussed across releases** (historical names; availability may vary). ([OpenAI Community][3])

---

## Appendix: Frontend consumption note

For SSE audio frames, your React app can decode base64 chunks into an `AudioContext` / `MediaSource` pipeline. Formats like **WAV** simplify streaming; **PCM16** offers lowest overhead for Realtime/WebRTC. Choose based on browser support and your latency/quality budget. (See OpenAI audio guides and Realtime docs for current format support.) ([OpenAI][1])

---

*Drop this file in your repo as `ADDENDUM-VOICE-STYLE.md`. If you want, I can tailor voice/style “contracts” for different demo modes (narrator, support agent, lively announcer) and wire a quick `<AudioPlayer>` that plays your streamed WAV/MP3 chunks smoothly with buffering.*

[1]: https://openai.com/index/introducing-gpt-realtime/ "Introducing gpt-realtime and Realtime API updates for production voice agents | OpenAI"
[2]: https://cookbook.openai.com/examples/realtime_prompting_guide?utm_source=chatgpt.com "Realtime Prompting Guide"
[3]: https://community.openai.com/t/new-realtime-api-voices-and-cache-pricing/998238?utm_source=chatgpt.com "New Realtime API voices and cache pricing"
[4]: https://openai.com/index/introducing-our-next-generation-audio-models/ "Introducing next-generation audio models in the API | OpenAI"
[5]: https://community.openai.com/t/speak-faster-instructions-that-work-for-real-time-api/971100?utm_source=chatgpt.com "\"Speak faster\" instructions that work for Real Time API?"

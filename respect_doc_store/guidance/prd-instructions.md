
In this PRD we are going to 1) switch to gpt-realtime mode for all api calls.  Change the fallback to enable this instead of 4o-preview. 2) enable and capture request and response transcriptions and display them in a new text box as they are streamed, labelled user and assistant.

There are two kinds of transcripts you may care about:

1. **User speech → text (ASR of your mic input)**
   This is **opt-in**. Enable it on the session, then you’ll receive events when the server finishes transcribing a user utterance.

```ts
// send over the data channel (or WS) right after connect
dataChannel.send(JSON.stringify({
  type: "session.update",
  session: {
    // choose a transcription model
    input_audio_transcription: { model: "whisper-1" },
    // (optional) voice activity detection so turns auto-commit
    turn_detection: { type: "server_vad" }
  }
}));
```

Then listen for the server’s **input transcription** event for each user utterance, e.g.
`conversation.item.audio_transcription.completed` (name per docs), and attach it to your UI/logs. ([Microsoft Learn][2])

2. **Assistant speech → text (transcript of model’s audio output)**
   As the assistant speaks, the server can stream **audio transcript deltas** and a final transcript for the response. You’ll see events like `response.audio_transcript.delta` followed by `response.audio_transcript.done` alongside the audio stream. Subscribe on the data channel and render/update live captions. ([HackMD][1])

> If your UI “isn’t tooled for text”, you still get these transcript events — you just aren’t displaying them yet. You can keep them hidden, use them for analytics, or surface them as captions/subtitles.

# Tiny TypeScript wiring example

```ts
// after WebRTC connect and dataChannel open:
dataChannel.addEventListener("message", (e) => {
  const evt = JSON.parse(e.data);

  // user-speech transcript finished
  if (evt.type === "conversation.item.audio_transcription.completed") {
    // evt.item?.content?.[0]?.transcript (shape may vary)
    console.log("USER SAID (final):", evt.transcript || evt.item?.transcript);
  }

  // assistant's live captions while it speaks
  if (evt.type === "response.audio_transcript.delta") {
    console.log("ASSISTANT (partial):", evt.delta);
  }
  if (evt.type === "response.audio_transcript.done") {
    console.log("ASSISTANT (final):", evt.transcript);
  }

  // response completion carries usage; sum for totals
  if (evt.type === "response.done") {
    const u = evt.response?.usage;
    // u.input_tokens, u.output_tokens, u.input_token_details.audio_tokens, etc.
  }
});

// opt-in user ASR + configure VAD
dataChannel.send(JSON.stringify({
  type: "session.update",
  session: {
    input_audio_transcription: { model: "whisper-1" },
    turn_detection: { type: "server_vad" }
  }
}));
```

# A couple of pro tips

Quick connect for gpt-realtime
import { RealtimeAgent, RealtimeSession, tool } from "@openai/agents/realtime";

// 1) Define your agent (add tools if you want)
const agent = new RealtimeAgent({
  name: "Assistant",
  instructions: "Be concise, friendly, and use tools when helpful.",
});

// 2) Create a session with server VAD (natural turns)
const session = new RealtimeSession(agent, {
  turnDetection: { type: "server_vad" },
});

// 3) Get mic and connect
export async function start() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  for (const t of stream.getAudioTracks()) session.pc.addTrack(t, stream);

  // Mint an ephemeral key on your server first
  const { ephemeralKey } = await (await fetch("/realtime/session", { method: "POST" })).json();

  await session.connect({
    apiKey: ephemeralKey,
    // **Important**: SDK will POST SDP to:
    // https://api.openai.com/v1/realtime?model=gpt-realtime
  });

  // Enable user-speech transcription (ASR)
  await session.update({
    input_audio_transcription: { model: "whisper-1" },
  });

  await session.say("Hi! I'm live and listening.");
}
Event hooks you’ll want (SDK-level)
// USER speech transcripts (from mic → text)
session.on("transcript", (deltaOrFinal) => {
  // Emits partials during speaking and a final string when committed
  // You can distinguish via shape/flag if you need; for UI just append.
  console.log("USER:", deltaOrFinal);
});

// ASSISTANT message (high-level)
session.on("response", (resp) => {
  // Text content (if any) is here
  console.log("ASSISTANT (text):", resp.text);
  // You’ll also hear audio via the remote track auto-played by the SDK
});

// ASSISTANT finished (authoritative usage lands here)
session.on("response.completed", (evt) => {
  const u = evt?.response?.usage;
  if (u) {
    // u.input_tokens, u.output_tokens, u.total_tokens
    // u.input_token_details?.audio_tokens, text_tokens, cached_tokens
    // u.output_token_details?.audio_tokens, text_tokens
    console.log("Usage for this turn:", u);
  }
});

// Tool calls & results (when the model invokes your tool)
session.on("tool_call", (call) => {
  console.log("Tool requested:", call.name, call.args);
});
session.on("tool_result", (res) => {
  console.log("Tool result:", res);
});

// Optional: interruptions (user speaks over TTS)
session.on("interrupt", () => {
  console.log("Interrupted assistant speech");
});
These are SDK events surfaced by @openai/agents/realtime. You don’t have to parse the low-level JSON events from the data channel; the SDK normalizes them for you and works fine with gpt-realtime.
Add a quick tool (optional)
const getClock = tool({
  name: "local_clock",
  description: "Return current local time",
  parameters: { type: "object", properties: {} },
  execute: async () => ({ now: new Date().toLocaleString() }),
});

agent.tools = [getClock];
agent.toolChoice = "auto"; // let the model decide when to call it
Notes specific to gpt-realtime
Endpoint the SDK will target under the hood:
POST https://api.openai.com/v1/realtime?model=gpt-realtime
(SDP in, SDP out; Content-Type/Accept: application/sdp.)
Context is held server-side for the life of the session (no need to resend history). You can still prune with conversation APIs, but via the SDK you typically just let it manage turns.
Transcripts:
User transcripts flow via session.on("transcript", ...) after you enabled input_audio_transcription.
Assistant text comes via session.on("response", ...) even if you’re primarily listening to audio.
Usage: authoritative token numbers arrive with response.completed.
If you want, I can fold this into your existing Vite page (/voice) and add a tiny “live captions + token counters” panel so you can see user/assistant text and per-turn usage while using gpt-realtime.

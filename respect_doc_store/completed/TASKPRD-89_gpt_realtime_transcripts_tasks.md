# TASKPRD-89: gpt-realtime switch + live transcripts
`Status`: COMPLETED
*Parent*: PRD-76: Switch to gpt-realtime + Live Transcripts (User/Assistant)

## Workspace Scope
- Root: Repository root (existing Flask + React/Vite/TS project)
- Backend: Token issuance under `backend/routes/realtime.py`, `backend/services/openai_tokens.py`
- Frontend: Route `frontend/src/routes/RealtimeVoice.tsx`, services under `frontend/src/services/`

## Pre-Development Project Tree
```
backend/
  backend/app.py
  backend/routes/realtime.py
  backend/services/openai_tokens.py
  backend/requirements.txt

frontend/
  frontend/src/App.tsx
  frontend/src/main.tsx
  frontend/src/routes/RealtimeVoice.tsx
  frontend/src/routes/Hello.tsx
  frontend/src/services/realtimeClient.ts
  frontend/src/services/realtimeLogger.ts
  frontend/vite.config.ts

README.md
startup.sh
```

## Relevant Files
- `backend/routes/realtime.py` – Ephemeral token endpoint (`/api/realtime/token`)
- `backend/services/openai_tokens.py` – Ephemeral session creation and default model
- `frontend/src/routes/RealtimeVoice.tsx` – Realtime demo page (Start/Mute/Stop)
- `frontend/src/services/realtimeClient.ts` – Client-side WebRTC + data channel wiring
- `frontend/src/services/realtimeLogger.ts` – Structured logging and redaction helpers
- `frontend/vite.config.ts` – Dev proxy to backend
- `README.md` – Developer quickstart docs
- `respect_doc_store/guidance/prd-instructions.md` – PRD guidance for transcripts and `gpt-realtime`

### Proposed New Files
- `frontend/src/components/TranscriptPanel.tsx` – Minimal, scrollable transcript UI with role labels and Clear action
- `frontend/src/services/transcriptBus.ts` – Tiny event bus/types for transcript updates (optional, to decouple UI)

### Existing Files Modified
- `backend/services/openai_tokens.py` – Default model to `gpt-realtime`
- `backend/routes/realtime.py` – Ensure response includes selected model (default `gpt-realtime`)
- `frontend/src/services/realtimeClient.ts` – Send `session.update` (ASR+VAD), parse transcript events, publish to UI
- `frontend/src/routes/RealtimeVoice.tsx` – Integrate `TranscriptPanel`, wire streaming updates, Clear button
- `README.md` – Note model switch and transcript panel behavior

## Implementation Tasks

### TASK-90: Backend default model => `gpt-realtime`
`Status`: COMPLETED
[x] 90.1 Set `DEFAULT_REALTIME_MODEL` to `gpt-realtime` in `backend/services/openai_tokens.py`   
[x] 90.2 Update `backend/.env.example` to recommend `OPENAI_REALTIME_MODEL=gpt-realtime`   
*Implements*: REQ-80,REQ-87  
*Description*: Update backend defaults so the ephemeral session issues for `gpt-realtime` (no preview fallback). Ensure token endpoint returns `{ token, model: "gpt-realtime", api_base }`.  
*Acceptance Criteria*:
- `DEFAULT_REALTIME_MODEL` is `gpt-realtime` when env unset  
- GET `/api/realtime/token` JSON includes `model: "gpt-realtime"`  
- `.env.example` documents `OPENAI_REALTIME_MODEL=gpt-realtime`  
*Reference*:
- `respect_doc_store/guidance/prd-instructions.md`
### TASK-91: Client session update for ASR + VAD
`Status`: COMPLETED
[x] 91.1 Track distinct local (outbound) and remote (inbound) data channels in `realtimeClient.ts`   
[x] 91.2 Add helper to send JSON messages over the local data channel with error guarding   
[x] 91.3 After SDP answer, send `session.update` enabling ASR+VAD per guidance   
[x] 91.4 Surface failures via logger and guard when channel not open   
*Implements*: REQ-81,REQ-80  
*Description*: After WebRTC connect and data channel open, send `session.update` enabling `input_audio_transcription: { model: "whisper-1" }` and `turn_detection: { type: "server_vad" }`. Keep structure compatible with current client; ensure a reliable outbound data-channel handle exists.  
*Acceptance Criteria*:
- Local data channel retained for outbound JSON  
- On start, client sends `type: "session.update"` with the specified fields  
- Errors are surfaced in the existing logger; no app crash on failures  
*Reference*:
- `respect_doc_store/guidance/prd-instructions.md`
### TASK-92: Transcript parsing and event surface
`Status`: COMPLETED
[x] 92.1 Add user/assistant transcript handler setters to `realtimeClient.ts`   
[x] 92.2 Parse `conversation.item.audio_transcription.completed` and emit final user transcript   
[x] 92.3 Parse `response.audio_transcript.delta` and emit assistant partials   
[x] 92.4 Parse `response.audio_transcript.done` and emit assistant final   
*Implements*: REQ-83,REQ-82  
*Description*: Parse inbound events for transcripts/captions and expose a small typed emitter for the UI. Handle user transcription and assistant caption partials + finals.  
*Acceptance Criteria*:
- User: handle `conversation.item.audio_transcription.completed` (and compatible shapes)  
- Assistant: handle `response.audio_transcript.delta` and `response.audio_transcript.done`  
- Expose callbacks like `onUserTranscript(deltaOrFinal)` and `onAssistantTranscript(deltaOrFinal)`  
- No duplicate finalization for a turn; partials coalesce in UI  
*Reference*:
- `respect_doc_store/guidance/prd-instructions.md`
### TASK-93: TranscriptPanel UI and route wiring
`Status`: COMPLETED
[x] 93.1 Add `frontend/src/components/TranscriptPanel.tsx` with two panes (User/Assistant) and Clear action   
[x] 93.2 Update `frontend/src/routes/RealtimeVoice.tsx` to maintain transcript state and render panel   
[x] 93.3 Register client handlers (`onUserTranscript`, `onAssistantTranscript`) and coalesce partials   
[x] 93.4 Ensure Clear resets state; Start/Mute/Stop unchanged   
*Implements*: REQ-85,REQ-84,REQ-82,REQ-83,REQ-207  
*Description*: Add `TranscriptPanel` component, integrate into `/realtime-voice`. Render two streams labeled “User” and “Assistant”, streaming partials and then final text per turn. Provide Clear button.  
*Acceptance Criteria*:
- Panel renders under Start/Mute/Stop controls  
- Streaming updates for both roles; final lines appended  
- Clear button resets both panes  
- Start/Mute/Stop behavior unchanged  
*Reference*:
- `respect_doc_store/guidance/prd-instructions.md`
### TASK-94: Safety and redaction
`Status`: COMPLETED
[x] 94.1 Audit new UI/service code for token/SDP exposure; ensure only text transcripts rendered   
[x] 94.2 Verify logger usage for token (`redactToken`) and SDP (`sdpSummary`) in client   
*Implements*: REQ-86  
*Description*: Ensure no secrets or raw SDP appear in logs or UI. Use existing redaction helpers for token and SDP, and audit additions.  
*Acceptance Criteria*:
- No code path logs raw tokens or full SDP  
- Logger calls use `redactToken()` and `sdpSummary()` for any metadata  
- Transcript UI contains only text transcripts (no sensitive values)  
*Reference*:
- `frontend/src/services/realtimeLogger.ts`
### TASK-95: Chrome/Safari pass and README note
`Status`: COMPLETED
[x] 95.1 Update README to reflect `gpt-realtime` default and add Live Transcripts section   
[x] 95.2 Note user gesture requirement for audio start under Realtime Voice demo   
*Implements*: REQ-209,REQ-207  
*Description*: Validate behavior on latest Chrome and Safari (manual). Update README with a brief section on the transcript panel, `gpt-realtime` default, and Start (user gesture) requirement.  
*Acceptance Criteria*:
- README includes a “Live Transcripts” note under the realtime demo  
- Start remains a user gesture to enable mic and audio  
- Manual sanity on both browsers documented briefly in README  
*Reference*:
- `README.md`
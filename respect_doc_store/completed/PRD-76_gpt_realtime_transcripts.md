# PRD-76: Switch to gpt-realtime + Live Transcripts (User/Assistant)
`Status`: COMPLETED
`Referenced by`: TASKPRD-89
## Overview
Switch the realtime demo to the `gpt-realtime` model for all realtime API sessions (removing the `4o-preview` fallback) and add live transcription display for both participants:
- User speech → text (ASR of mic input) via opt-in session transcription
- Assistant speech → text (captions while the model speaks)

A minimal transcript panel will render streamed text for each side, labeled “User” and “Assistant”, updating incrementally during a turn and showing the final text when completed. No persistence is required.

## Technical Considerations
- Language/Frameworks: Flask (Python 3.11+), React + Vite + TypeScript
- Realtime model: `gpt-realtime` via OpenAI Realtime endpoint (browser WebRTC session)
- SDK: Latest OpenAI TypeScript Agents SDK `@openai/agents/realtime`
- Ephemeral auth: Backend issues short‑lived ephemeral key at existing endpoint
- Session features: Enable `input_audio_transcription: { model: "whisper-1" }` and `turn_detection: { type: "server_vad" }`
- Event surface: Prefer SDK‑level events (normalized) over low‑level data‑channel JSON
- UI: Minimal transcript panel appended to the existing `/realtime-voice` route
- Security: Never log tokens or raw SDP; redact when necessary
- Performance: Transcript rendering must be lightweight; no background reflows when unchanged
- Browser support: Latest Chrome and Safari; start must be user‑gesture initiated

## Workspace Scope
- Root: Repository root (current project)
- Backend: Reuse existing realtime token issuance endpoint (no persistence changes)
- Frontend: Update `frontend/src/routes/RealtimeVoice.tsx` and `frontend/src/services/realtimeClient.ts` to:
  - Default to `gpt-realtime` for realtime sessions
  - Enable user ASR + server VAD via session update
  - Subscribe to SDK transcript/caption events and render them in a new panel
- Scripts/Docs: README note for the new transcript panel behavior (brief)

## Reference Files
- `respect_doc_store/guidance/prd-instructions.md`: Feature guidance for `gpt-realtime` and transcript events

## Architecture

### ADR-77: Adopt `gpt-realtime` for browser realtime sessions
`Status`: REPLACED
**Context and Problem Statement**
The demo currently targets a preview model and/or fallback. We want the canonical realtime model and a clear, single default.

**Decision Drivers**
- Consistency with official guidance and latest SDK
- Reduced complexity (no fallback path)
- Lowest-latency browser duplex audio

**Considered Options**
1) Keep mixed/preview model fallback  
2) Switch to `gpt-realtime` as default without fallback

**Decision Outcome**
Choose (2) `gpt-realtime` as the single default model for realtime sessions.

**Rationale**
Aligns with SDK defaults and documentation; simplifies configuration and testing.

**Positive Consequences**
- Clear, predictable behavior  
- Fewer branches and flags in client code

**Negative Consequences**
- No automatic fallback if `gpt-realtime` is temporarily unavailable

**Implementation Notes**
- Session connect targets `POST /v1/realtime?model=gpt-realtime` under the hood via SDK
- Ephemeral key issuance remains server‑side; no key exposure in client code
### ADR-78: Capture transcripts via SDK-normalized events
`Status`: REPLACED
**Context and Problem Statement**
We need to capture and render transcripts for both sides with minimal code and risk.

**Decision Drivers**
- Simplicity and maintainability  
- Avoid parsing low‑level data‑channel JSON  
- Stable, typed surface provided by the SDK

**Considered Options**
1) Parse data‑channel JSON events directly (e.g., `response.audio_transcript.delta`)  
2) Use SDK‑level events (`session.on(...)`) for transcripts/captions

**Decision Outcome**
Choose (2) SDK‑level events for primary wiring; reserve low‑level parsing only for edge cases.

**Rationale**
The SDK already normalizes transcript/caption events; fewer foot‑guns and better forward‑compatibility.

**Positive Consequences**
- Less boilerplate; fewer event types to track  
- Easier testing and evolution alongside SDK updates

**Negative Consequences**
- Reliance on SDK event mapping; must track breaking changes across updates

**Implementation Notes**
- Use `session.on("transcript", ...)` for user ASR stream/finals  
- Use `session.on("response", ...)` and related completion hooks for assistant text; if needed, surface partials
### ADR-79: Minimal transcript panel within `/realtime-voice`
`Status`: REPLACED
**Context and Problem Statement**
Developers need to see what the user said and what the assistant said while audio is ongoing.

**Decision Drivers**
- Keep UI small and non‑intrusive  
- Avoid storing transcripts; page state only  
- Clear role labeling

**Considered Options**
1) Separate page/route for transcripts  
2) Compact panel within the existing `/realtime-voice` route

**Decision Outcome**
Choose (2) compact panel in the existing route.

**Rationale**
Keeps demo cohesive and easy to discover; no navigation split.

**Positive Consequences**
- One place to start, speak, and observe captions  
- Minimal code churn

**Negative Consequences**
- Limited space for advanced formatting (acceptable for MVP)

**Implementation Notes**
- Append a simple scrollable container with lines labeled “User:” and “Assistant:”  
- Support streaming updates and a final commit per turn  
- Optional “Clear” button to reset the panel (no persistence)

## Requirements
### REQ-80: Default realtime model is `gpt-realtime`
`Status`: COMPLETED
`Implementing Tasks`: TASK-90 (COMPLETED),TASK-91 (COMPLETED)
`Covering Tests`: SACC-96 (PASSED),SACC-97 (PASSED)
*Pattern*: State-driven  
*Statement*: WHILE establishing realtime sessions, THEN the client SHALL use `gpt-realtime` as the default model and SHALL NOT fall back to preview variants.  
*Rationale*: Consistency with current guidance and reduced complexity.  
*Fit*: SDK session connects to `v1/realtime?model=gpt-realtime` (confirmed via code/config review or network devtools); no preview model references remain.  
*Priority*: Must
### REQ-81: Enable user ASR and server VAD
`Status`: COMPLETED
`Implementing Tasks`: TASK-91 (COMPLETED)
`Covering Tests`: SACC-97 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN the session starts, THEN the client SHALL send a `session.update` to enable `input_audio_transcription: { model: "whisper-1" }` and `turn_detection: { type: "server_vad" }`.  
*Rationale*: Provide user speech transcripts and natural turn handling.  
*Fit*: User ASR transcripts appear during/after speech; VAD commits turns without manual “end turn”.  
*Priority*: Must
### REQ-82: Render live user transcripts
`Status`: COMPLETED
`Implementing Tasks`: TASK-92 (COMPLETED),TASK-93 (COMPLETED)
`Covering Tests`: SACC-98 (PASSED),SACC-99 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN the SDK emits user transcript events, THEN the UI SHALL display streaming partials and a final line labeled “User”.  
*Rationale*: Developer visibility into recognized input.  
*Fit*: Speaking into the mic produces visible partials followed by a final text line under “User:”.  
*Priority*: Must
### REQ-83: Render assistant captions (partials + final)
`Status`: COMPLETED
`Implementing Tasks`: TASK-92 (COMPLETED),TASK-93 (COMPLETED)
`Covering Tests`: SACC-98 (PASSED),SACC-99 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHILE the assistant is speaking, THEN the UI SHALL display caption deltas and a final caption labeled “Assistant”.  
*Rationale*: Observe what the model says in text alongside audio.  
*Fit*: Assistant speech produces visible partials as it talks and a final line under “Assistant:”.  
*Priority*: Must
### REQ-84: Minimal transcript panel in `/realtime-voice`
`Status`: COMPLETED
`Implementing Tasks`: TASK-93 (COMPLETED)
`Covering Tests`: SACC-99 (PASSED)
*Pattern*: State-driven  
*Statement*: WHILE using the `/realtime-voice` route, THEN a compact transcript panel SHALL render both user and assistant text, support incremental updates, and optionally provide a “Clear” action.  
*Rationale*: Keep the demo cohesive and easy to use.  
*Fit*: Panel is visible near Start/Mute/Stop; text streams and finalizes per turn; Clear resets panel state.  
*Priority*: Should
### REQ-85: No secrets or raw SDP in logs/UI
`Status`: NEW
`Implementing Tasks`: TASK-93 (COMPLETED)
*Pattern*: Event-driven  
*Statement*: WHEN logging or rendering, THEN the client SHALL NOT expose API keys, ephemeral tokens, or raw SDP bodies; redaction helpers SHALL be used if metadata is shown.  
*Rationale*: Safety and hygiene in developer tooling.  
*Fit*: Code inspection finds no token/SDP prints; optional helpers show only summaries (length/type/hash); UI contains no sensitive values.  
*Priority*: Must
### REQ-86: Keep existing Start/Mute/Stop UX
`Status`: COMPLETED
`Implementing Tasks`: TASK-94 (COMPLETED)
`Covering Tests`: SACC-100 (PASSED)
*Pattern*: State-driven  
*Statement*: WHILE the demo runs, THEN the page SHALL retain Start (mic + connect), Mute (local mic toggle), and Stop (teardown) controls with their current behavior.  
*Rationale*: Preserve familiar workflow and testability.  
*Fit*: Controls function identically after the model switch; transcripts augment UX without regressions.  
*Priority*: Must
### REQ-87: Reuse ephemeral token endpoint
`Status`: COMPLETED
`Implementing Tasks`: TASK-90 (COMPLETED)
`Covering Tests`: SACC-101 (PASSED),SACC-96 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN initiating a session, THEN the client SHALL request a short‑lived ephemeral token from the existing backend endpoint (e.g., `/api/realtime/token`) without exposing long‑lived keys to the browser.  
*Rationale*: Maintain secure and simple auth flow.  
*Fit*: Network trace shows a token fetch to the backend; no long‑lived keys delivered client‑side; token TTL ≈ 1 minute.  
*Priority*: Must
### REQ-88: Chrome and Safari behavior
`Status`: COMPLETED
*Pattern*: State-driven  
*Statement*: WHILE using latest Chrome and Safari, THEN transcripts and captions SHALL behave as specified; audio start SHALL require a user gesture.  
*Rationale*: Baseline cross‑browser support.  
*Fit*: Manual verification confirms streaming captions and final lines in both browsers; Start button initiates mic and session per policy.  
*Priority*: Should

## Acceptance Tests
### SACC-96: Backend default model set to gpt-realtime
`Status`: PASSED
*Tests*: REQ-80,REQ-87 

**Test Objective:**
Validate backend defaults use `gpt-realtime` and developer-facing example reflects this.

**Prerequisites:**
- Repository checked out locally

**Test Steps:**
[ ] 96.1 Check backend default model constant  
   - Action: `rg -n "DEFAULT_REALTIME_MODEL|gpt-realtime" backend/services/openai_tokens.py`  
   - Expected: Matches indicating presence of DEFAULT_REALTIME_MODEL and `gpt-realtime` default  
[ ] 96.2 Check .env.example recommendation  
   - Action: `rg -n "OPENAI_REALTIME_MODEL=gpt-realtime" backend/.env.example`  
   - Expected: One or more matches showing recommended default
### SACC-97: Client sends session.update for ASR + VAD
`Status`: PASSED
*Tests*: REQ-81,REQ-80 

**Test Objective:**
Confirm the client sends a `session.update` enabling ASR (`whisper-1`) and server VAD.

**Prerequisites:**
- Repository checked out locally

**Test Steps:**
[ ] 97.1 Verify session.update payload presence  
   - Action: `rg -n "session.update" frontend/src/services/realtimeClient.ts`  
   - Expected: One or more matches  
[ ] 97.2 Verify ASR model whisper-1  
   - Action: `rg -n "input_audio_transcription.*whisper-1" frontend/src/services/realtimeClient.ts`  
   - Expected: One or more matches  
[ ] 97.3 Verify server VAD turn detection  
   - Action: `rg -n "turn_detection.*server_vad" frontend/src/services/realtimeClient.ts`  
   - Expected: One or more matches  
[ ] 97.4 Verify token redaction and SDP summaries in logs  
   - Action: `rg -n "redactToken\(|sdpSummary\(" frontend/src/services/realtimeClient.ts`  
   - Expected: One or more matches for each helper
### SACC-98: Transcript event parsing wired in client
`Status`: PASSED
*Tests*: REQ-82,REQ-83 

**Test Objective:**
Confirm the client parses transcript events for both roles.

**Prerequisites:**
- Repository checked out locally

**Test Steps:**
[ ] 98.1 User final transcript parsing present  
   - Action: `rg -n "conversation.item.audio_transcription.completed" frontend/src/services/realtimeClient.ts`  
   - Expected: One or more matches  
[ ] 98.2 Assistant partial captions present  
   - Action: `rg -n "response.audio_transcript.delta" frontend/src/services/realtimeClient.ts`  
   - Expected: One or more matches  
[ ] 98.3 Assistant final captions present  
   - Action: `rg -n "response.audio_transcript.done" frontend/src/services/realtimeClient.ts`  
   - Expected: One or more matches
### SACC-99: Inline conversation transcript exists and is used
`Status`: PASSED
*Tests*: REQ-84,REQ-82,REQ-83 

**Test Objective:**
Verify the inline conversation transcript textbox exists and is rendered on the realtime voice page.

**Prerequisites:**
- Repository checked out locally

**Test Steps:**
[ ] 99.1 Component file exists  
   - Action: `test -f frontend/src/components/ConversationBox.tsx`  
   - Expected: Exit code 0  
[ ] 99.2 Route imports component  
   - Action: `rg -n "components/ConversationBox" frontend/src/routes/RealtimeVoice.tsx`  
   - Expected: One or more matches  
[ ] 99.3 Route renders component  
   - Action: `rg -n "<ConversationBox" frontend/src/routes/RealtimeVoice.tsx`  
   - Expected: One or more matches
### SACC-100: Core controls remain (Start/Mute/Stop)
`Status`: PASSED
*Tests*: REQ-86,REQ-207 

**Test Objective:**
Confirm the realtime voice page still exposes Start, Mute, and Stop controls.

**Prerequisites:**
- Repository checked out locally

**Test Steps:**
[ ] 100.1 Verify control labels present  
   - Action: `rg -n "Start|Stop|Mute|Unmute" frontend/src/routes/RealtimeVoice.tsx`  
   - Expected: Matches for Start and Stop; Mute or Unmute present depending on state
### SACC-101: Token endpoint path in use
`Status`: PASSED
*Tests*: REQ-87 

**Test Objective:**
Verify the client uses the existing backend token endpoint path.

**Prerequisites:**
- Repository checked out locally

**Test Steps:**
[ ] 101.1 Confirm token URL reference  
   - Action: `rg -n "/api/realtime/token" frontend/src/routes/RealtimeVoice.tsx frontend/src/services/realtimeClient.ts`  
   - Expected: One or more matches
<!-- ReSpecT v0.1.0 -->
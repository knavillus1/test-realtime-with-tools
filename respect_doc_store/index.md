# ReSpecT Artifact ID Index

This file tracks all artifacts in the ReSpecT repository with their metadata.
Schema Version: 1.1

Format: ID,ARTIFACT_ID,NAME,STATUS,IS_FILE,PARENT
- ID: Sequential numeric identifier
- ARTIFACT_ID: Full artifact ID (e.g., PRD-1, REQ-2)
- NAME: Human-readable artifact name (optional)
- STATUS: Current artifact status (optional)
- IS_FILE: true if artifact has own file, false if referenced only
- PARENT: Parent artifact ID for nested artifacts, null for top-level files

## Artifact Index

1,PRD-1,Greenfield Flask + React/Vite/TS Scaffold,COMPLETED,true,
2,ADR-2,Monorepo layout with split front/back dev servers,REPLACED,false,PRD-1
3,ADR-3,Dependency and environment management,REPLACED,false,PRD-1
4,ADR-4,Hello-world API and frontend route,REPLACED,false,PRD-1
5,REQ-5,Idempotent startup script,COMPLETED,false,PRD-1
6,REQ-6,Ports and configuration,COMPLETED,false,PRD-1
7,REQ-7,Minimal documentation,COMPLETED,false,PRD-1
8,REQ-8,Repository scaffolding,COMPLETED,false,PRD-1
9,REQ-9,Backend health endpoint,COMPLETED,false,PRD-1
10,REQ-10,Hello-world backend endpoint,COMPLETED,false,PRD-1
11,REQ-11,Frontend scaffold (Vite React TS),COMPLETED,false,PRD-1
12,REQ-12,Hello-world frontend route,COMPLETED,false,PRD-1
13,REQ-13,Dev proxy or CORS setup,COMPLETED,false,PRD-1
14,TASKPRD-14,Scaffold Backend + Frontend + Startup Script,COMPLETED,true,
15,TASK-15,Scaffold backend with Flask and health endpoint,COMPLETED,false,TASKPRD-14
16,TASK-16,Implement hello-world backend route,COMPLETED,false,TASKPRD-14
17,TASK-17,Scaffold frontend with Vite React TypeScript,COMPLETED,false,TASKPRD-14
18,TASK-18,Implement Hello route in frontend,COMPLETED,false,TASKPRD-14
19,TASK-19,Configure dev proxy or CORS for seamless DX,COMPLETED,false,TASKPRD-14
20,TASK-20,Implement idempotent startup.sh,COMPLETED,false,TASKPRD-14
21,SACC-21,Verify repository scaffolding exists,PASSED,false,PRD-1
22,SACC-22,Backend health endpoint responds OK,PASSED,false,PRD-1
23,SACC-23,Hello endpoint returns expected message,PASSED,false,PRD-1
24,SACC-24,Frontend root renders link to hello demo,PASSED,false,PRD-1
25,SACC-25,Hello route fetches /api/hello,PASSED,false,PRD-1
26,SACC-26,Dev proxy configured for /api,PASSED,false,PRD-1
27,SACC-27,Startup script is idempotent and graceful,PASSED,false,PRD-1
28,SACC-28,Ports configurable via env,PASSED,false,PRD-1
29,SACC-29,Minimal README present with quickstart,PASSED,false,PRD-1
30,PRD-30,Realtime Voice Demo (WebRTC + Agents SDK),COMPLETED,true,
31,ADR-31,Direct WebRTC browser connection using Agents SDK,REPLACED,false,PRD-30
32,ADR-32,Ephemeral token issuance via Flask endpoint,REPLACED,false,PRD-30
33,REQ-33,Dependency updates,COMPLETED,false,PRD-30
34,REQ-34,Update `startup.sh` as needed,COMPLETED,false,PRD-30
35,REQ-35,Unit tests and `run_tests.sh`,COMPLETED,false,PRD-30
36,REQ-36,"Cross‑browser behavior (Chrome, Safari)",COMPLETED,false,PRD-30
37,REQ-37,Minimal documentation,COMPLETED,false,PRD-30
38,REQ-38,Backend token endpoint `/api/realtime/token`,COMPLETED,false,PRD-30
39,REQ-39,Frontend route `/realtime-voice`,COMPLETED,false,PRD-30
40,REQ-40,Audio send/receive over WebRTC,COMPLETED,false,PRD-30
42,REQ-42,Backend module structure,COMPLETED,false,PRD-30
43,REQ-43,Frontend module structure,COMPLETED,false,PRD-30
44,REQ-44,Environment configuration and `.env.example`,COMPLETED,false,PRD-30
45,TASKPRD-45,Realtime Voice Demo Tasks,COMPLETED,true,
46,TASK-46,Backend realtime blueprint and token service,COMPLETED,false,TASKPRD-45
47,TASK-47,Frontend realtime client and route,COMPLETED,false,TASKPRD-45
48,TASK-48,Dependencies and environment configuration,COMPLETED,false,TASKPRD-45
49,TASK-49,Update startup script for new demo,COMPLETED,false,TASKPRD-45
50,TASK-50,Tests and unified test runner,COMPLETED,false,TASKPRD-45
51,TASK-51,Documentation and discoverability,COMPLETED,false,TASKPRD-45
52,UACC-52,Backend token endpoint issues ephemeral token,PASSED,false,PRD-30
53,UACC-53,Frontend /realtime-voice connects and plays audio,PASSED,false,PRD-30
54,UACC-54,Startup and tests scripts operate,PASSED,false,PRD-30
55,UACC-55,Documentation and discoverability,PASSED,false,PRD-30
56,UACC-56,Dependencies and environment configuration present,PASSED,false,PRD-30
57,PRD-57,Realtime Voice Debug Logging Toggle,COMPLETED,true,
58,ADR-58,"UI-controlled, sanitized debug logging for Realtime Voice",REPLACED,false,PRD-57
59,REQ-59,UI debug toggle control,COMPLETED,false,PRD-57
60,REQ-60,Client debug flag and structured logs,COMPLETED,false,PRD-57
61,REQ-61,Redaction and safety,COMPLETED,false,PRD-57
62,REQ-62,Default off and no persistence,COMPLETED,false,PRD-57
63,REQ-63,Minimal performance impact when off,COMPLETED,false,PRD-57
64,REQ-64,Documentation note,COMPLETED,false,PRD-57
65,TASKPRD-65,Realtime Voice Debug Logging Tasks,COMPLETED,true,
66,TASK-66,Add Debug toggle UI to Realtime Voice page,COMPLETED,false,TASKPRD-65
67,TASK-67,Introduce structured logger with redaction policy,COMPLETED,false,TASKPRD-65
68,TASK-68,Wire client debug flag and lifecycle logging,COMPLETED,false,TASKPRD-65
69,TASK-69,Integrate UI toggle with client debug state,COMPLETED,false,TASKPRD-65
70,TASK-70,Sanitize all sensitive logging points,COMPLETED,false,TASKPRD-65
71,TASK-71,Update README with Debug toggle usage,COMPLETED,false,TASKPRD-65
72,SACC-72,UI Debug Toggle visible and default-off,PASSED,false,PRD-57
73,SACC-73,Client logging gated and lifecycle instrumentation present,PASSED,false,PRD-57
74,SACC-74,Sensitive data never logged,PASSED,false,PRD-57
75,SACC-75,README documents Debug toggle,PASSED,false,PRD-57
76,PRD-76,Switch to gpt-realtime + Live Transcripts (User/Assistant),COMPLETED,true,
77,ADR-77,Adopt `gpt-realtime` for browser realtime sessions,REPLACED,false,PRD-76
78,ADR-78,Capture transcripts via SDK-normalized events,REPLACED,false,PRD-76
79,ADR-79,Minimal transcript panel within `/realtime-voice`,REPLACED,false,PRD-76
80,REQ-80,Default realtime model is `gpt-realtime`,COMPLETED,false,PRD-76
81,REQ-81,Enable user ASR and server VAD,COMPLETED,false,PRD-76
82,REQ-82,Render live user transcripts,COMPLETED,false,PRD-76
83,REQ-83,Render assistant captions (partials + final),COMPLETED,false,PRD-76
84,REQ-84,Minimal transcript panel in `/realtime-voice`,COMPLETED,false,PRD-76
85,REQ-85,No secrets or raw SDP in logs/UI,NEW,false,PRD-76
86,REQ-86,Keep existing Start/Mute/Stop UX,COMPLETED,false,PRD-76
87,REQ-87,Reuse ephemeral token endpoint,COMPLETED,false,PRD-76
88,REQ-88,Chrome and Safari behavior,COMPLETED,false,PRD-76
89,TASKPRD-89,gpt-realtime switch + live transcripts,COMPLETED,true,
90,TASK-90,Backend default model => `gpt-realtime`,COMPLETED,false,TASKPRD-89
91,TASK-91,Client session update for ASR + VAD,COMPLETED,false,TASKPRD-89
92,TASK-92,Transcript parsing and event surface,COMPLETED,false,TASKPRD-89
93,TASK-93,TranscriptPanel UI and route wiring,COMPLETED,false,TASKPRD-89
94,TASK-94,Safety and redaction,COMPLETED,false,TASKPRD-89
95,TASK-95,Chrome/Safari pass and README note,COMPLETED,false,TASKPRD-89
96,SACC-96,Backend default model set to gpt-realtime,PASSED,false,PRD-76
97,SACC-97,Client sends session.update for ASR + VAD,PASSED,false,PRD-76
98,SACC-98,Transcript event parsing wired in client,PASSED,false,PRD-76
99,SACC-99,TranscriptPanel UI exists and is used,PASSED,false,PRD-76
100,SACC-100,Core controls remain (Start/Mute/Stop),PASSED,false,PRD-76
101,SACC-101,Token endpoint path in use,PASSED,false,PRD-76
102,PRD-102,Camera-Enabled Realtime Voice Agent,COMPLETED,true,
103,ADR-103,Gate camera capabilities behind explicit opt-in,REPLACED,false,PRD-102
104,ADR-104,Implement camera capture tool with live preview,REPLACED,false,PRD-102
105,REQ-105,Agent prompt and tool usage,COMPLETED,false,PRD-102
106,REQ-106,Browser support and gesture requirements,COMPLETED,false,PRD-102
107,REQ-107,No secrets in UI/logs,COMPLETED,false,PRD-102
108,REQ-108,Camera enable toggle in UI,COMPLETED,false,PRD-102
109,REQ-109,Expose camera tool only when enabled,COMPLETED,false,PRD-102
110,REQ-110,Live preview while camera is enabled,COMPLETED,false,PRD-102
111,REQ-111,Display last captured image,COMPLETED,false,PRD-102
112,REQ-112,Structured debug logging (redacted),COMPLETED,false,PRD-102
113,REQ-113,Capture quality and throttling,COMPLETED,false,PRD-102
114,REQ-114,Graceful handling of denied permission,COMPLETED,false,PRD-102
115,TASKPRD-115,Camera-Enabled Realtime Tasks,COMPLETED,true,
116,TASK-116,Add Camera Enabled toggle and panel UI,COMPLETED,false,TASKPRD-115
117,TASK-117,Implement `capture_camera` tool (browser),COMPLETED,false,TASKPRD-115
118,TASK-118,Gate tool registration and session wiring,COMPLETED,false,TASKPRD-115
119,TASK-119,Structured debug logging with redaction,COMPLETED,false,TASKPRD-115
120,TASK-120,Permission and gesture handling,COMPLETED,false,TASKPRD-115
121,TASK-121,Throttling and capture quality controls,COMPLETED,false,TASKPRD-115
122,SACC-122,Structured Logging Redaction,PASSED,false,PRD-102
123,UACC-123,Enable Camera and Permission Handling,PASSED,false,PRD-102
124,UACC-124,Most Recent Capture Display and Quality,PASSED,false,PRD-102
125,UACC-125,Tool Exposure and Agent Instructions,PASSED,false,PRD-102
126,UACC-126,Gesture and Browser Support,PASSED,false,PRD-102
127,ASD-127,Test Realtime with Tools Architecture Summary 2025-09-12,REPLACED,true,
128,PRD-128,Architecture Review and Refactor Plan,COMPLETED,true,
129,ADR-129,Backend import structure as a proper package,REPLACED,false,PRD-128
130,ADR-130,Centralized runtime configuration module,REPLACED,false,PRD-128
131,ADR-131,"Extract lightweight, testable rate limiter utility",REPLACED,false,PRD-128
132,ADR-132,Keep stdlib HTTP for tokens with retries/injection,REPLACED,false,PRD-128
133,ADR-133,"CORS policy remains response-specific, no credentials",REPLACED,false,PRD-128
134,ADR-134,Modularize RealtimeVoiceClient into focused units,REPLACED,false,PRD-128
135,ADR-135,Clarify DataChannel roles and send path,REPLACED,false,PRD-128
136,ADR-136,Event parsing router for DC messages,REPLACED,false,PRD-128
137,REQ-137,Package backend and clean imports,COMPLETED,false,PRD-128
138,REQ-138,Central config module with env parsing,COMPLETED,false,PRD-128
139,REQ-139,Rate limiter utility and tests,COMPLETED,false,PRD-128
140,REQ-140,Token HTTP layer with retry and DI,COMPLETED,false,PRD-128
141,REQ-141,Document CORS allowlist policy,COMPLETED,false,PRD-128
142,REQ-142,Split realtime client into modules,COMPLETED,false,PRD-128
143,REQ-143,DC event router with normalized shapes,COMPLETED,false,PRD-128
144,REQ-144,Tool call handler module for camera capture,COMPLETED,false,PRD-128
145,REQ-145,Clarify DC send path and state gating,COMPLETED,false,PRD-128
146,REQ-146,Expand frontend unit tests,CANCELLED,false,PRD-128
147,REQ-147,Documentation updates,COMPLETED,false,PRD-128
148,TASKPRD-148,Architecture Refactor Implementation Tasks,COMPLETED,true,
149,TASK-149,Package backend and clean imports,COMPLETED,false,TASKPRD-148
150,TASK-150,Centralized runtime configuration module,COMPLETED,false,TASKPRD-148
151,TASK-151,Extract rate limiter utility and integrate,COMPLETED,false,TASKPRD-148
152,TASK-152,Token HTTP layer with retry and DI,COMPLETED,false,TASKPRD-148
153,TASK-153,Split frontend Realtime client into modules,COMPLETED,false,TASKPRD-148
154,TASK-154,"DC event router, send gating, and camera handler",COMPLETED,false,TASKPRD-148
155,SACC-155,Backend tests validate refactor and config,PASSED,false,PRD-128
156,SACC-156,Frontend tests validate module split and DC routing,PASSED,false,PRD-128
157,UACC-157,Dev environment ready and tests runnable,PASSED,false,PRD-128
158,UACC-158,Documentation reflects config and CORS policy,PASSED,false,PRD-128
159,ASD-159,Test Realtime with Tools Architecture Summary 2025-09-12,ACTIVE,true,
160,PRD-160,Realtime Voice UI Styling and Layout (Ableton-style),COMPLETED,true,
161,ADR-161,Styling and Theming Architecture for Realtime Voice,ACTIVE,false,PRD-160
162,REQ-162,Theme switching and persistence,COMPLETED,false,PRD-160
163,REQ-163,Styling system and stylesheet,COMPLETED,false,PRD-160
164,REQ-164,Accessibility and semantics,COMPLETED,false,PRD-160
165,REQ-165,Non-functional constraints,COMPLETED,false,PRD-160
166,REQ-166,Out of scope (first pass),COMPLETED,false,PRD-160
167,REQ-167,Topbar controls and brand,COMPLETED,false,PRD-160
168,REQ-168,Camera enabled and Debug toggles,COMPLETED,false,PRD-160
169,REQ-169,Two-column layout with sidebar,COMPLETED,false,PRD-160
170,REQ-170,Controls panel with session status,COMPLETED,false,PRD-160
171,REQ-171,Camera panel (live + capture),COMPLETED,false,PRD-160
172,REQ-172,Transcript panel with composer,COMPLETED,false,PRD-160
173,REQ-173,"Meter panels (Mic, Connection, Tokens)",COMPLETED,false,PRD-160
174,TASKPRD-174,Realtime Voice UI Styling Tasks,COMPLETED,true,
175,TASK-175,Add route stylesheet and theme system,COMPLETED,false,TASKPRD-174
176,TASK-176,Implement topbar controls and toggles,COMPLETED,false,TASKPRD-174
177,TASK-177,Sidebar and responsive two-column layout,COMPLETED,false,TASKPRD-174
178,TASK-178,Controls and Transcript panels,COMPLETED,false,TASKPRD-174
179,TASK-179,Camera panels and capture workflow,COMPLETED,false,TASKPRD-174
180,TASK-180,Meters section (mic/connection/tokens),COMPLETED,false,TASKPRD-174
181,SACC-181,Styling + Theme System Validation,PASSED,false,PRD-160
182,SACC-182,Layout + Sidebar + Controls,PASSED,false,PRD-160
183,SACC-183,Camera + Transcript + Meters,PASSED,false,PRD-160
184,PRD-184,Camera Source Debug Log Noise Reduction,COMPLETED,true,
185,ADR-185,Stabilize Camera Source Logging Path,,false,PRD-184
186,REQ-186,Suppress duplicate camera source logs,COMPLETED,false,PRD-184
187,REQ-187,Stabilize React camera source provider,COMPLETED,false,PRD-184
188,REQ-188,Automated tests for logging guard,COMPLETED,false,PRD-184
189,REQ-189,Preserve developer workflows,COMPLETED,false,PRD-184
190,TASKPRD-190,Camera Source Debug Log Noise Reduction Tasks,COMPLETED,true,
191,TASK-191,Guard duplicate camera source updates inside RealtimeVoiceClient,COMPLETED,false,TASKPRD-190
192,TASK-192,Stabilize camera source callbacks in RealtimeVoice route,COMPLETED,false,TASKPRD-190
193,TASK-193,Add frontend tests for camera source logging guard,COMPLETED,false,TASKPRD-190
194,SACC-194,Validate automated camera logging safeguards,PASSED,false,PRD-184
195,UACC-195,Verify camera log noise reduction in UI,PASSED,false,PRD-184

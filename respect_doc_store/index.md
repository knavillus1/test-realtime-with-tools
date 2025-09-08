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

1,PRD-1,Greenfield Web App Scaffold (Flask + React + Vite + TypeScript),COMPLETED,true,
2,ADR-2,Development Integration and Orchestration,REPLACED,false,PRD-1
3,REQ-3,Backend Flask skeleton and /api/hello,COMPLETED,false,PRD-1
4,REQ-4,Frontend React + Vite + TypeScript scaffold,COMPLETED,false,PRD-1
5,REQ-5,Dev proxy configuration,COMPLETED,false,PRD-1
6,REQ-6,Idempotent startup.sh with graceful shutdown,COMPLETED,false,PRD-1
7,REQ-7,Environment targets and constraints,COMPLETED,false,PRD-1
8,TASKPRD-8,Greenfield Scaffold Implementation Tasks,COMPLETED,true,
9,TASK-9,Initialize Flask backend with /api/hello,COMPLETED,false,TASKPRD-8
10,TASK-10,Scaffold React + Vite + TypeScript frontend,COMPLETED,false,TASKPRD-8
11,TASK-11,Configure Vite dev proxy for /api,COMPLETED,false,TASKPRD-8
12,TASK-12,Implement idempotent startup.sh with graceful shutdown,COMPLETED,false,TASKPRD-8
13,TASK-13,Verify end-to-end integration,COMPLETED,false,TASKPRD-8
14,TASK-14,Document environment targets and usage,COMPLETED,false,TASKPRD-8
15,UACC-15,Startup script boots both servers and stops cleanly,PASSED,false,PRD-1
16,UACC-16,Backend /api/hello returns JSON message,PASSED,false,PRD-1
17,UACC-17,Vite proxy routes /api via port 5173,PASSED,false,PRD-1
18,UACC-18,Frontend landing page renders backend message,PASSED,false,PRD-1
19,UACC-19,Environment targets and versions confirm,PASSED,false,PRD-1
20,TASKPRD-20,Fix Vite dev proxy reachability via 127.0.0.1,COMPLETED,true,
21,TASK-21,Ensure Vite is reachable at 127.0.0.1:5173 and proxies /api,COMPLETED,false,TASKPRD-20
22,ASD-22,Greenfield Web App Scaffold Architecture Summary 2025-09-05,REPLACED,true,
23,PRD-23,Realtime Voice Phase 1 (Full‑Duplex WebRTC),COMPLETED,true,
24,ADR-24,Realtime Architecture and Packaging (WebRTC + Ephemeral Tokens),REPLACED,false,PRD-23
25,REQ-25,Remote audio playback,COMPLETED,false,PRD-23
26,REQ-26,Error handling and user feedback,COMPLETED,false,PRD-23
27,REQ-27,Chrome‑first compatibility,COMPLETED,false,PRD-23
28,REQ-28,Security constraints,COMPLETED,false,PRD-23
29,REQ-29,Dev workflow compatibility,COMPLETED,false,PRD-23
30,REQ-30,"Minimal logging, no PII",COMPLETED,false,PRD-23
31,REQ-31,Full‑duplex WebRTC session,COMPLETED,false,PRD-23
32,REQ-32,Ephemeral token mint endpoint,COMPLETED,false,PRD-23
33,REQ-33,Microphone capture & permissions,COMPLETED,false,PRD-23
34,REQ-34,Mute/unmute control,COMPLETED,false,PRD-23
35,REQ-35,Start/Stop session control,COMPLETED,false,PRD-23
36,REQ-36,Minimal UI with future hooks,COMPLETED,false,PRD-23
37,REQ-37,Package separation for realtime,COMPLETED,false,PRD-23
38,TASKPRD-38,Realtime Voice Phase 1 Tasks,COMPLETED,true,
39,TASK-39,Backend token mint endpoint and server utils,COMPLETED,false,TASKPRD-38
40,TASK-40,Realtime client package (browser/WebRTC),COMPLETED,false,TASKPRD-38
41,TASK-41,"Minimal UI component (Start/Stop, Mute/Unmute)",COMPLETED,false,TASKPRD-38
42,TASK-42,Package separation and workspace integration,COMPLETED,false,TASKPRD-38
43,TASK-43,Error handling and minimal logging (no PII),COMPLETED,false,TASKPRD-38
44,TASK-44,Chrome‑first validation and workflow compatibility,COMPLETED,false,TASKPRD-38
45,SACC-45,Code Structure and Packaging Verification,PASSED,false,PRD-23
46,SACC-46,Error Handling and Minimal Logging,PASSED,false,PRD-23
47,UACC-47,"Realtime Voice Smoke Test (Start/Stop, Mute/Unmute, Audio)",PASSED,false,PRD-23
48,UACC-48,Backend Token Endpoint and Security Checks,PASSED,false,PRD-23
49,PRD-49,"Realtime Voice UI Update (Remove Hello World, Static Voices, Style Instructions)",COMPLETED,true,
50,ADR-50,UI Consolidation and Route Strategy,,false,PRD-49
51,ADR-51,Configuration and Persistence (Static Voices + localStorage),,false,PRD-49
52,REQ-52,Remove Hello‑World backend and frontend,COMPLETED,false,PRD-49
53,REQ-53,Chrome‑first support,COMPLETED,false,PRD-49
54,REQ-54,Voice UI route and landing,COMPLETED,false,PRD-49
55,REQ-55,Style instructions input,COMPLETED,false,PRD-49
56,REQ-56,Persist UI settings in localStorage,COMPLETED,false,PRD-49
57,REQ-57,Static voice list via bundled JSON,COMPLETED,false,PRD-49
58,REQ-58,Debug panel toggle; debug off by default,COMPLETED,false,PRD-49
59,REQ-59,Single theme with future flexibility,COMPLETED,false,PRD-49
60,REQ-60,No transcripts in UI,COMPLETED,false,PRD-49
61,REQ-61,Accessibility and hotkeys,COMPLETED,false,PRD-49
62,TASKPRD-62,Realtime Voice UI Update Tasks,COMPLETED,true,
63,TASK-63,Remove Hello‑World backend and frontend,COMPLETED,false,TASKPRD-62
64,TASK-64,Voice UI route and landing,COMPLETED,false,TASKPRD-62
65,TASK-65,Style instructions input and wiring,COMPLETED,false,TASKPRD-62
66,TASK-66,Persist UI settings in localStorage,COMPLETED,false,TASKPRD-62
67,TASK-67,Static voice list via bundled JSON,COMPLETED,false,TASKPRD-62
68,TASK-68,"Debug toggle, single theme, no transcripts, a11y + hotkeys",COMPLETED,false,TASKPRD-62
69,SACC-69,Verify Hello-World removal (no /api/hello refs),PASSED,false,PRD-49
70,SACC-70,Static voices JSON imported; no network fetch,PASSED,false,PRD-49
71,UACC-71,Voice UI route at /voice; home shows voice,PASSED,false,PRD-49
72,UACC-72,Style instructions applied and persisted,PASSED,false,PRD-49
73,UACC-73,"Debug toggle, single theme, no transcripts, a11y + hotkeys",PASSED,false,PRD-49
74,PRD-74,"Realtime Voice Phase 2 — True Realtime (WebRTC), Themes, Turn Detection",COMPLETED,true,
75,ADR-75,Transport — WebRTC Realtime with Ephemeral Credentials,REPLACED,false,PRD-74
76,ADR-76,UI and Theme Strategy,REPLACED,false,PRD-74
77,ADR-77,Automatic Turn Detection Mapping,REPLACED,false,PRD-74
78,ADR-78,Voice Options and Instructions,REPLACED,false,PRD-74
79,ADR-79,Routing and Page Entry,REPLACED,false,PRD-74
80,ADR-80,Privacy and Debugging,REPLACED,false,PRD-74
81,REQ-81,WebRTC Realtime integration (full-duplex),COMPLETED,false,PRD-74
82,REQ-82,Ephemeral token endpoint,COMPLETED,false,PRD-74
83,REQ-83,Exact UI parity with design,COMPLETED,false,PRD-74
84,REQ-84,"Theme switcher (Aurora, Sunset, Seafoam)",COMPLETED,false,PRD-74
85,REQ-85,Automatic turn detection (Normal/Semantic/Disabled),COMPLETED,false,PRD-74
86,REQ-86,Voice picker from bundled JSON,COMPLETED,false,PRD-74
87,REQ-87,Voice instructions input and application,COMPLETED,false,PRD-74
88,REQ-88,Persist all UI settings,COMPLETED,false,PRD-74
89,REQ-89,Debug panel toggle; no transcripts,COMPLETED,false,PRD-74
90,REQ-90,Accessibility and hotkeys,COMPLETED,false,PRD-74
91,REQ-91,Routes,COMPLETED,false,PRD-74
92,REQ-92,Acceptance environment — Chrome on macOS,COMPLETED,false,PRD-74
93,TASKPRD-93,Realtime Voice Phase 2 Tasks,COMPLETED,true,
94,TASK-94,Backend ephemeral token endpoint (GET) + compatibility,COMPLETED,false,TASKPRD-93
95,TASK-95,WebRTC realtime integration (full-duplex) in client,COMPLETED,false,TASKPRD-93
96,TASK-96,UI parity and routing per `ui_design.html`,COMPLETED,false,TASKPRD-93
97,TASK-97,"Theme switcher (Aurora/default, Sunset, Seafoam) + persistence",COMPLETED,false,TASKPRD-93
98,TASK-98,Automatic turn detection controls + session updates,COMPLETED,false,TASKPRD-93
99,TASK-99,Voice selection and style instructions; debug panel; persistence,COMPLETED,false,TASKPRD-93
100,TASK-100,Full layout and styling per UI prototype,COMPLETED,false,TASKPRD-93
101,UACC-101,Realtime connection start/stop behaves correctly,PASSED,false,PRD-74
102,UACC-102,Accessibility and hotkeys operate,PASSED,false,PRD-74
103,UACC-103,Routes / and /voice load the UI,PASSED,false,PRD-74
104,UACC-104,Acceptance verified in Chrome on macOS,PASSED,false,PRD-74
105,UACC-105,Ephemeral token endpoint returns secure short-lived token,PASSED,false,PRD-74
106,UACC-106,UI matches reference design exactly,PASSED,false,PRD-74
107,UACC-107,Theme switcher works and persists,PASSED,false,PRD-74
108,UACC-108,Turn detection modes function as specified,PASSED,false,PRD-74
109,UACC-109,Voice picker loads from bundled JSON and defaults to Marin,PASSED,false,PRD-74
110,UACC-110,Voice instructions apply to the session,PASSED,false,PRD-74
111,UACC-111,All UI settings persist and restore,PASSED,false,PRD-74
112,UACC-112,Debug panel toggles; no transcripts stored or shown,PASSED,false,PRD-74
113,ASD-113,Greenfield Web App Scaffold (Realtime Voice) Architecture Summary 2025-09-07,ACTIVE,true,
114,PRD-114,Migrate Realtime to TypeScript Agents SDK (WebRTC) + Camera Capture + MCP Toggle,TESTING,true,
115,ADR-115,Realtime client migration to TypeScript Agents SDK,,false,PRD-114
116,ADR-116,Ephemeral session keys via backend token endpoint,,false,PRD-114
117,ADR-117,Camera capture tool and UI gating,,false,PRD-114
118,ADR-118,MCP tools enablement (stub only),,false,PRD-114
119,ADR-119,Remove legacy realtime client code,,false,PRD-114
120,REQ-120,Turn detection defaults and updates,TESTING,false,PRD-114
121,REQ-121,Camera capture tool gated by UI toggle,TESTING,false,PRD-114
122,REQ-122,Camera privacy and UX,TESTING,false,PRD-114
123,REQ-123,MCP tools enablement (stub only),TESTING,false,PRD-114
124,REQ-124,Remove legacy realtime code,TESTING,false,PRD-114
125,REQ-125,Acceptance environment,TESTING,false,PRD-114
126,REQ-126,"Accessibility, persistence, and privacy unaffected",TESTING,false,PRD-114
127,REQ-127,Remove unused/deprecated codebase elements,TESTING,false,PRD-114
128,REQ-128,Replace browser realtime with Agents SDK,TESTING,false,PRD-114
129,REQ-129,Preserve voice selection and model choice,TESTING,false,PRD-114
130,REQ-130,Ephemeral token endpoint usage,TESTING,false,PRD-114
131,TASKPRD-131,Agents SDK Migration + Camera + MCP Tasks,COMPLETED,true,
132,TASK-132,Integrate Agents SDK Realtime in frontend,COMPLETED,false,TASKPRD-131
133,TASK-133,Voice/model controls and persistence,COMPLETED,false,TASKPRD-131
134,TASK-134,Camera capture tool with explicit UI gating,COMPLETED,false,TASKPRD-131
135,TASK-135,MCP tools enablement (stub only),COMPLETED,false,TASKPRD-131
136,TASK-136,Remove legacy realtime client and dead code,COMPLETED,false,TASKPRD-131
137,TASK-137,Security and acceptance verification,COMPLETED,false,TASKPRD-131
138,SACC-138,Legacy realtime client fully removed,NEW,false,PRD-114
139,SACC-139,Agents SDK integration and tools present,NEW,false,PRD-114
140,SACC-140,Backend ephemeral token route and TTL enforcement,NEW,false,PRD-114
141,SACC-141,No transcript persistence introduced,NEW,false,PRD-114
142,UACC-142,Realtime session lifecycle; voice/model; turn detection,NEW,false,PRD-114
143,UACC-143,Ephemeral token endpoint and TTL,NEW,false,PRD-114
144,UACC-144,"Camera capture gating, indicator, and privacy",NEW,false,PRD-114
145,UACC-145,MCP tools toggle (stub behavior),NEW,false,PRD-114
146,UACC-146,"Acceptance environment, a11y, hotkeys, persistence, and transcripts",NEW,false,PRD-114

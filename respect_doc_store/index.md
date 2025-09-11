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
2,ADR-2,Monorepo layout with split front/back dev servers,ACTIVE,false,PRD-1
3,ADR-3,Dependency and environment management,ACTIVE,false,PRD-1
4,ADR-4,Hello-world API and frontend route,ACTIVE,false,PRD-1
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
30,PRD-30,Realtime Voice Demo (WebRTC + Agents SDK),ACTIVE,true,
31,ADR-31,Direct WebRTC browser connection using Agents SDK,,false,PRD-30
32,ADR-32,Ephemeral token issuance via Flask endpoint,,false,PRD-30
33,REQ-33,Dependency updates,NEW,false,PRD-30
34,REQ-34,Update `startup.sh` as needed,NEW,false,PRD-30
35,REQ-35,Unit tests and `run_tests.sh`,NEW,false,PRD-30
36,REQ-36,"Cross‑browser behavior (Chrome, Safari)",NEW,false,PRD-30
37,REQ-37,Minimal documentation,NEW,false,PRD-30
38,REQ-38,Backend token endpoint `/api/realtime/token`,NEW,false,PRD-30
39,REQ-39,Frontend route `/realtime-voice`,NEW,false,PRD-30
40,REQ-40,Audio send/receive over WebRTC,NEW,false,PRD-30
41,REQ-41,No persistence of user audio/data,NEW,false,PRD-30
42,REQ-42,Backend module structure,NEW,false,PRD-30
43,REQ-43,Frontend module structure,NEW,false,PRD-30
44,REQ-44,Environment configuration and `.env.example`,NEW,false,PRD-30
45,TASKPRD-45,Realtime Voice Demo Tasks,ACTIVE,true,
46,TASK-46,Backend realtime blueprint and token service,NEW,false,TASKPRD-45
47,TASK-47,Frontend realtime client and route,NEW,false,TASKPRD-45
48,TASK-48,Dependencies and environment configuration,NEW,false,TASKPRD-45
49,TASK-49,Update startup script for new demo,NEW,false,TASKPRD-45
50,TASK-50,Tests and unified test runner,NEW,false,TASKPRD-45
51,TASK-51,Documentation and discoverability,NEW,false,TASKPRD-45

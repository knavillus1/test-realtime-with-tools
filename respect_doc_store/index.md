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

1,PRD-1,Flask + React/Vite Scaffold,TESTING,true,
2,ADR-2,Monorepo Layout and Process Model,,false,PRD-1
3,ADR-3,Dev Integration via Vite Proxy,,false,PRD-1
4,ADR-4,Python Dependencies and Venv with `uv`,,false,PRD-1
5,REQ-5,Create initial project structure,TESTING,false,PRD-1
6,REQ-6,Minimal Flask backend,TESTING,false,PRD-1
7,REQ-7,Vite + React scaffold,TESTING,false,PRD-1
8,REQ-8,Static Hello World page,TESTING,false,PRD-1
9,REQ-9,Backend-powered Hello World page,TESTING,false,PRD-1
10,REQ-10,Vite dev proxy for API,TESTING,false,PRD-1
11,REQ-11,Root `startup.sh` script (idempotent),TESTING,false,PRD-1
12,REQ-12,Basic documentation,TESTING,false,PRD-1
13,TASKPRD-13,Tasks for Flask + React/Vite Scaffold,COMPLETED,true,
14,TASK-14,Initialize repo structure and base config,COMPLETED,false,TASKPRD-13
15,TASK-15,Scaffold minimal Flask backend with uv,COMPLETED,false,TASKPRD-13
16,TASK-16,Scaffold Vite + React app with dev proxy,COMPLETED,false,TASKPRD-13
17,TASK-17,Implement Hello pages and routing,COMPLETED,false,TASKPRD-13
18,TASK-18,Create idempotent root startup.sh,COMPLETED,false,TASKPRD-13
19,TASK-19,Add README with quickstart and troubleshooting,COMPLETED,false,TASKPRD-13
20,SACC-20,Repo structure and docs present,NEW,false,PRD-1
21,SACC-21,Backend API endpoints respond,NEW,false,PRD-1
22,SACC-22,startup.sh is idempotent,NEW,false,PRD-1
23,SACC-23,Frontend dev server and API proxy work,NEW,false,PRD-1
24,UACC-24,Static Hello page renders,NEW,false,PRD-1
25,UACC-25,API Hello page renders backend message,NEW,false,PRD-1

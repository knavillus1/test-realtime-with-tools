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

1,PRD-1,Greenfield Monorepo (Flask API + React/Vite UI),ACTIVE,true,
2,ADR-2,Monorepo Structure, Tooling, and Runtime Versions,,false,PRD-1
3,REQ-3,Monorepo directory layout,NEW,false,PRD-1
4,REQ-4,Backend hello endpoint,NEW,false,PRD-1
5,REQ-5,Frontend hello page,NEW,false,PRD-1
6,REQ-6,CORS for local development,NEW,false,PRD-1
7,REQ-7,Idempotent startup.sh using uv,NEW,false,PRD-1
8,REQ-8,Node.js runtime handling,NEW,false,PRD-1
9,REQ-9,Clean shutdown and logs,NEW,false,PRD-1
10,TASKPRD-10,Bootstrap Monorepo,COMPLETED,false,
11,TASK-11,Scaffold monorepo structure and docs,COMPLETED,false,TASKPRD-10
12,TASK-12,Implement Flask backend with hello endpoint and CORS,COMPLETED,false,TASKPRD-10
13,TASK-13,Create React + Vite frontend and render backend message,COMPLETED,false,TASKPRD-10
14,TASK-14,Implement idempotent startup.sh using uv and npm,COMPLETED,false,TASKPRD-10
15,TASK-15,Handle Node.js 20+ detection and optional nvm usage,COMPLETED,false,TASKPRD-10
16,TASK-16,Developer experience polish and troubleshooting,COMPLETED,false,TASKPRD-10

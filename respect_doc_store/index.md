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

1,PRD-1,Greenfield Web App Scaffold (Flask + React + Vite + TypeScript),ACTIVE,true,
2,ADR-2,Development Integration and Orchestration,,false,PRD-1
3,REQ-3,Backend Flask skeleton and /api/hello,NEW,false,PRD-1
4,REQ-4,Frontend React + Vite + TypeScript scaffold,NEW,false,PRD-1
5,REQ-5,Dev proxy configuration,NEW,false,PRD-1
6,REQ-6,Idempotent startup.sh with graceful shutdown,NEW,false,PRD-1
7,REQ-7,Environment targets and constraints,NEW,false,PRD-1
8,TASKPRD-8,Greenfield Scaffold Implementation Tasks,ACTIVE,true,
9,TASK-9,Initialize Flask backend with /api/hello,NEW,false,TASKPRD-8
10,TASK-10,Scaffold React + Vite + TypeScript frontend,NEW,false,TASKPRD-8
11,TASK-11,Configure Vite dev proxy for /api,NEW,false,TASKPRD-8
12,TASK-12,Implement idempotent startup.sh with graceful shutdown,NEW,false,TASKPRD-8
13,TASK-13,Verify end-to-end integration,NEW,false,TASKPRD-8
14,TASK-14,Document environment targets and usage,NEW,false,TASKPRD-8

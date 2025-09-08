# ASD-22: Greenfield Web App Scaffold Architecture Summary 2025-09-05
`Status`: COMPLETED  

## Overview
This project is a minimal, development-focused scaffold consisting of a Flask backend and a React + Vite + TypeScript frontend. The frontend consumes backend APIs via a Vite development proxy that forwards requests from "/api" to the Flask server, eliminating CORS complexity during development. A single `startup.sh` orchestrates environment bootstrap and concurrent dev server execution on macOS. The architecture is intentionally simple (modular monolith with two dev processes) to maximize developer productivity.

## Purpose and Scope
- Purpose: Establish a clear, current view of the system architecture to aid onboarding, design discussions, and future changes.
- Scope: The repository at root (backend/, frontend/, startup.sh) and the development environment (macOS). Production build/deployment is out of scope for this ASD.

## Change Context Since Last ASD
This is the first ASD for the project. It consolidates initial design decisions and the current implementation.
- Referenced ADRs: ADR-2 — Development Integration and Orchestration (Vite dev proxy to Flask)
- Referenced PRDs: PRD-1 — Greenfield Web App Scaffold (Flask + React + Vite + TypeScript)

## Architecture Principles and Quality Attributes
- Principles: Simplicity, Clear Separation of Concerns, Idempotent Setup, Minimal Tooling.
- Quality Attributes: Developer Experience, Maintainability, Observability (basic), Reliability (dev), Performance (adequate for dev).

## System Modules and Boundaries

### Module: Backend API (Flask)
- Responsibility: Provide HTTP API mounted under `/api`, currently `GET /api/hello` returns a greeting message.
- Key Entities/Concepts: Flask app factory, Blueprint `api_bp`.
- Public Interfaces (provided):
  - HTTP JSON API: `GET /api/hello` → `{ message: string }` (200)
- Consumed Interfaces (required): None at present.
- Data Owned: None (no persistence yet).
- Observability: Standard Flask logs to stdout.
- Risks/Notes: No auth, no versioning, dev-only; future growth may introduce persistence and routing versioning.

### Module: Frontend App (React + Vite + TypeScript)
- Responsibility: Render UI and call backend APIs via the dev proxy.
- Key Entities/Concepts: React root (`src/main.tsx`), `App.tsx` fetches `/api/hello`.
- Public Interfaces (provided): Static assets served by Vite in dev.
- Consumed Interfaces (required): HTTP API at `/api` (proxied to Flask by Vite).
- Data Owned: In-memory component state only.
- Observability: Browser console; Vite dev server logs.
- Risks/Notes: Dev proxy only; production integration strategy TBD.

### Module: Dev Orchestration (startup.sh)
- Responsibility: Idempotent bootstrap and concurrent process orchestration for dev environment.
- Key Entities/Concepts: `uv` virtualenv management (Python 3.11), `npm install`, process lifecycle and cleanup.
- Public Interfaces (provided): CLI script `./startup.sh`.
- Consumed Interfaces (required): `uv`, Python, Node.js/npm, shell environment.
- Data Owned: `.venv` directory, `node_modules/` in `frontend/`.
- Observability: Console logs; traps SIGINT for graceful shutdown.

## Dependency Graphs
```text
 [Frontend (React+Vite)] --HTTP /api--> [Vite Dev Proxy] --HTTP--> [Backend (Flask)]
            ^                                                        
            |                                    
        (User)                                        

 [startup.sh] -> boots/starts -> [Flask] and [Vite]
```

```mermaid
graph TD
  User --> Frontend
  Frontend -->|/api/*| ViteProxy
  ViteProxy -->|http://127.0.0.1:5000| Backend
  Startup[startup.sh] --> Backend
  Startup --> Frontend
```

## Interfaces and Contracts

### Interface: Hello API
- Producer/Owner: Backend API (Flask)
- Consumer(s): Frontend App
- Type: HTTP JSON
- Endpoint/Path: `GET /api/hello`
- Request/Input: None
- Response/Output: `{ "message": string }` (200)
- Errors/Retry/Idempotency: Default Flask behavior; no retries; idempotent GET.
- Versioning/Compatibility: Unversioned; dev-only endpoint, subject to change.

## Data Architecture
- Datastores: None (no persistence in this scaffold).
- Schemas: N/A
- Data flows: Frontend fetch -> Backend returns ephemeral JSON.
- Retention and Backup: N/A
- Privacy/Security: No PII; dev-only sample endpoint.

## Deployment Architecture
- Environments: DEV only.
- Topology: Two local processes on `127.0.0.1` — Flask on port `5000`, Vite on port `5173`.
- Release Strategy: N/A (dev).
- Config/Secrets: N/A; minimal defaults via `startup.sh`.
- Scaling/HA: N/A for dev; single-node workstation.

## Observability and Operations
- Logging: Flask and Vite logs to console.
- Metrics: None.
- Tracing: None.
- Alerts/Runbooks: N/A.

## Security and Compliance
- AuthN/AuthZ: None in dev.
- Network: Localhost-only (`127.0.0.1`).
- Dependencies: Managed via `backend/requirements.txt` and `frontend/package.json`.
- Compliance: Not applicable.

## Project Structure (Tree) and Notable Classes
```text
<root>
  backend/
    app.py                 # Flask app, /api blueprint, /api/hello
    requirements.txt       # Backend dependencies (Flask)
  frontend/
    src/
      App.tsx              # Fetches /api/hello and renders message
      main.tsx             # React root setup
    index.html             # Vite entry
    vite.config.ts         # Dev proxy /api -> 127.0.0.1:5000
    package.json           # React/Vite/TS deps
  startup.sh               # Orchestrates dev environment and processes
  .venv/                   # Python virtualenv (generated)
```

Notable Classes/Files
- `backend/app.py`: Flask blueprint `api_bp` and `GET /api/hello`.
- `frontend/src/App.tsx`: Calls `/api/hello` and renders the result.
- `frontend/vite.config.ts`: Dev proxy that forwards `/api/*` to Flask.
- `startup.sh`: Idempotent setup and concurrent process orchestration.

<!-- ReSpecT v0.1.0 -->
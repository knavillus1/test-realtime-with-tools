# TASKPRD-20: Fix Vite dev proxy reachability via 127.0.0.1
`Status`: COMPLETED
*Parent*: PRD-1: Greenfield Web App Scaffold (Flask + React + Vite + TypeScript)  

## Workspace Scope
- Root: `/Users/kevinsullivan/code/test-app`
- In scope: Frontend Vite dev server configuration (proxy + host binding)
- Out of scope: Production build/deploy, CI/CD, containerization

## Pre-Development Project Tree
Project root: `/Users/kevinsullivan/code/test-app`

- backend/
  - app.py
  - requirements.txt
- frontend/
  - index.html
  - package.json
  - tsconfig.json
  - vite.config.ts
  - src/
- startup.sh

## Relevant Files

### Proposed New Files
- None

### Existing Files Modified
- `frontend/vite.config.ts` - Set `server.host` to `"127.0.0.1"` and `strictPort: true` to ensure Vite is reachable at `http://127.0.0.1:5173` and stays on the specified port.

## Implementation Tasks

### TASK-21: Ensure Vite is reachable at 127.0.0.1:5173 and proxies /api
`Status`: COMPLETED
[x] 21.1 Update `frontend/vite.config.ts` to set `server.host = "127.0.0.1"` and `server.strictPort = true`.  
[x] 21.2 Sanity-check TypeScript config compiles and Vite boots without config errors.  
[x] 21.3 Verify `curl -s http://127.0.0.1:5173/api/hello` returns backend JSON (HTTP 200).  
[x] 21.4 Open `http://127.0.0.1:5173` and confirm no CORS errors when fetching `/api/hello`.  
*Implements*: UACC-17,REQ-5  
*Description*: Update Vite dev server configuration so the server binds to IPv4 loopback and remains on port 5173, ensuring the proxy to the Flask backend works when accessed via `http://127.0.0.1:5173`.  
*Acceptance Criteria*:
- `frontend/vite.config.ts` includes `server.host = "127.0.0.1"` and `server.strictPort = true` alongside existing proxy mapping for `/api` to `http://127.0.0.1:5000`.  
- With backend running on 5000 and Vite on 5173, `curl -s http://127.0.0.1:5173/api/hello` returns HTTP 200 with the backend JSON.  
- Visiting `http://127.0.0.1:5173` in a browser shows no CORS-related errors when the page fetches `/api/hello`.  
*Reference*:
- `frontend/vite.config.ts`
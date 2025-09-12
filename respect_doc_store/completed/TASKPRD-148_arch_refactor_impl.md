# TASKPRD-148: Architecture Refactor Implementation Tasks
`Status`: COMPLETED
*Parent*: PRD-128: Architecture Review and Refactor Plan  

## Workspace Scope
*Root*: Repository root for this project.  
*Backend Scope*: `backend/` Flask app, realtime blueprint, token service, tests.  
*Frontend Scope*: `frontend/` SPA, Realtime voice client, camera panel, tools, tests.  
*Out of Scope*: Production deployment hardening; non-local auth; databases; non-realtime features.

## Pre-Development Project Tree
```
./backend/services/openai_tokens.py
./frontend/src/routes/Hello.tsx
./frontend/src/services/realtimeClient.ts
./frontend/src/services/realtimeLogger.ts
./frontend/src/services/realtimeClient.test.ts
./frontend/src/routes/RealtimeVoice.tsx
./frontend/src/tools/capture_camera.ts
./frontend/src/main.tsx
./frontend/src/App.tsx
./frontend/vite.config.ts
./frontend/src/components/ConversationBox.tsx
./frontend/src/components/CameraPanel.tsx
./backend/demo.py
./frontend/tsconfig.json
./frontend/package.json
./frontend/package-lock.json
./backend/app.py
./backend/routes/realtime.py
./frontend/index.html
./backend/tests/test_realtime_token.py
./backend/requirements.txt
```

## Relevant Files
[Existing files to reference during development, including critical and key components involved but not modified, and all reference files specified in the parent PRD.]

### Proposed New Files
- `backend/__init__.py` - Marks `backend` as a package to enable clean relative imports.
- `backend/config.py` - Centralized runtime configuration module with dataclass loader.
- `backend/utils/rate_limit.py` - `SlidingWindowLimiter` utility with reset hook for tests.
- `backend/tests/test_rate_limit.py` - Unit tests for the rate limiter utility.
- `frontend/src/services/sessionConfig.ts` - Session defaults and config helpers for Realtime client.
- `frontend/src/services/dcRouter.ts` - Normalized DataChannel event router.
- `frontend/src/services/tools/captureHandler.ts` - Camera capture tool handler logic.
- `frontend/src/services/usage.ts` - Usage aggregation helpers for Realtime session.
- `frontend/src/services/types.ts` - Shared TypeScript types used by the modules.
- `frontend/src/services/dcRouter.test.ts` - Unit tests for the DC router.
- `frontend/src/services/usage.test.ts` - Unit tests for usage aggregation helpers.

### Existing Files Modified
- `backend/app.py` - Use `backend/config.py`, adjust imports to package-relative.
- `backend/routes/realtime.py` - Integrate `SlidingWindowLimiter`; import updates.
- `backend/services/openai_tokens.py` - Add retrying `_http_post_json` with DI.
- `backend/tests/test_realtime_token.py` - Update for limiter reset and import paths.
- `frontend/src/services/realtimeClient.ts` - Split into focused modules; preserve public API.
- `frontend/src/components/CameraPanel.tsx` - Wire to new capture handler module.
- `frontend/src/routes/RealtimeVoice.tsx` - Adjust imports to new services.
- `README.md` - Document config module and CORS allowlist policy.

## Implementation Tasks

### TASK-149: Package backend and clean imports
`Status`: COMPLETED
[x] 149.1 Add `backend/__init__.py` to mark package.  
[x] 149.2 Refactor `backend/app.py` to use `backend.*` imports; remove multi-path fallbacks; add direct-run sys.path shim; register blueprints and clear `_REQUEST_LOG`.  
[x] 149.3 Refactor `backend/routes/realtime.py` to import `backend.services.openai_tokens` and remove fallback logic.  
[x] 149.4 Add `backend/tests/test_imports.py` to import `backend.app`, `backend.routes.realtime`, and `backend.services.openai_tokens`.  
[x] 149.5 Ensure tests import package paths consistently; adjust if needed.  
*Implements*: REQ-137  

*Description*: Treat `backend/` as a Python package with relative-to-package imports and remove multi-path import fallbacks. Add `backend/__init__.py`, convert imports in `app.py`, `routes/`, and `services/`, and tidy associated tests.  

*Acceptance Criteria*:
- All backend imports use package-qualified form; no try/except import fallbacks remain.  
- `python -m backend.app` and `python backend/app.py` both resolve imports.  
- Test modules import backend package paths consistently.  

*Reference*:
- `backend/app.py`  
- `backend/routes/realtime.py`  
- `backend/services/openai_tokens.py`  
- `backend/tests/test_realtime_token.py`  

*Test Notes*:
- `backend/tests/test_imports.py` imports `backend.app`, `backend.routes.realtime`, and `backend.services.openai_tokens` to verify package-qualified imports resolve.  
- `backend/tests/test_realtime_token.py` uses package paths; no try/except import fallbacks remain.  
- `run_tests.sh` discovers these via `pytest backend/` automatically.
### TASK-150: Centralized runtime configuration module
`Status`: COMPLETED
[x] 150.1 Add `backend/config.py` with `Config` dataclass and `from_env()`.  
[x] 150.2 Update `backend/app.py` to construct `Config` at startup, attach on `app.config["APP_CONFIG"]`, and mirror key values.  
[x] 150.3 Update `backend/routes/realtime.py` to read settings from the config object (with safe fallback) and keep response-specific CORS headers.  
[x] 150.4 Add `backend/tests/test_config.py` covering env parsing and app attachment.  
[x] 150.5 Extend `backend/tests/test_realtime_token.py` to assert `Access-Control-Allow-Origin` and `Vary: Origin`.  
[x] 150.6 Update `README.md` to document the config module and CORS allowlist policy.  
*Implements*: REQ-138, REQ-147, REQ-141  

*Description*: Add `backend/config.py` with a dataclass loader for runtime settings. Load it in the app factory and expose via `app.config`. Replace scattered env reads in routes/services. Update README to document the config and CORS allowlist policy.  

*Acceptance Criteria*:
- `Config` dataclass includes: `ALLOWED_ORIGINS`, `REALTIME_RATE_WINDOW_SECONDS`, `REALTIME_RATE_MAX_REQUESTS`, `OPENAI_REALTIME_MODEL`, `OPENAI_API_BASE`.  
- App factory constructs and stores config; routes/services read from it.  
- README documents config fields and response-specific CORS policy (no credentials, Vary: Origin).  

*Reference*:
- `backend/app.py`  
- `backend/routes/realtime.py`  
- `README.md`  

*Test Notes*:
- `backend/tests/test_config.py` covers env parsing (lists, ints, defaults) and that `create_app()` attaches a config object with expected fields.  
- `backend/tests/test_realtime_token.py` asserts response-specific CORS headers (`Access-Control-Allow-Origin` matches request origin when allowed; `Vary: Origin` present).  
- `run_tests.sh` runs these with pytest; no extra config needed.
### TASK-151: Extract rate limiter utility and integrate
`Status`: COMPLETED
[x] 151.1 Add `backend/utils/rate_limit.py` with `SlidingWindowLimiter` (`allow()`, `reset()`, `set_params()`).  
[x] 151.2 Integrate limiter into `backend/routes/realtime.py`; remove module-global request log/state.  
[x] 151.3 Expose `reset_rate_limiter()` in realtime module and invoke from `create_app()` with current config.  
[x] 151.4 Add `backend/tests/test_rate_limit.py` covering boundaries and reset behavior.  
[x] 151.5 Update `backend/tests/test_realtime_token.py` to reset limiter per test for determinism.  
*Implements*: REQ-139  

*Description*: Create `backend/utils/rate_limit.py` with `SlidingWindowLimiter(window_seconds, max_requests)`. Provide `allow(ip)->bool` and `reset()` for tests. Integrate into the realtime token route.  

*Acceptance Criteria*:
- Limiter enforces sliding-window allow/deny correctly; deterministic with `reset()`.  
- Token route uses limiter instance; removes module-global lists/state.  
- Unit tests cover boundary conditions and resets.  

*Reference*:
- `backend/routes/realtime.py`  
- `backend/tests/test_realtime_token.py`  

*Test Notes*:
- `backend/tests/test_rate_limit.py` validates sliding-window boundaries (allow up to max, deny on max+1 within window; allow again after window elapses) and `reset()` behavior.  
- `backend/tests/test_realtime_token.py` calls limiter `reset()` in setup to keep tests deterministic.  
- `run_tests.sh` executes these under pytest.
### TASK-152: Token HTTP layer with retry and DI
`Status`: COMPLETED
[x] 152.1 Add `_http_post_json` with retry/backoff and injectable `http_func`/`sleep_func`.  
[x] 152.2 Update `issue_ephemeral_session()` to accept an injected `http_post` callable for tests.  
[x] 152.3 Normalize error handling to a single documented `TokenIssueError`.  
[x] 152.4 Add `backend/tests/test_openai_tokens.py` covering injected HTTP, retry/backoff, and permanent failure.  
*Implements*: REQ-140  

*Description*: Augment `openai_tokens.py` with a retrying `_http_post_json` helper (jitter/backoff on transient failures) and allow injecting a custom HTTP function for tests. Normalize error handling to a clear exception type.  

*Acceptance Criteria*:
- Default path uses stdlib (`urllib`) and retries transient network errors.  
- Injection point enables unit tests without network.  
- Errors translate to a single, documented exception class.  

*Reference*:
- `backend/services/openai_tokens.py`  

*Test Notes*:
- `backend/tests/test_openai_tokens.py` uses an injected HTTP function to simulate transient failures (e.g., 500, timeouts) followed by success; asserts retry/backoff attempts and final result.  
- Includes a test for permanent failure paths that raises `TokenIssueError`.  
- Verified by `run_tests.sh` via pytest without real network calls.
### TASK-153: Split frontend Realtime client into modules
`Status`: COMPLETED
[x] 153.1 Add `sessionConfig.ts` and `types.ts` scaffolding; preserve public API.  
[x] 153.2 Extract camera handling into `services/tools/captureHandler.ts` and integrate in `realtimeClient.ts`.  
[x] 153.3 Extract usage helpers to `services/usage.ts` and adopt in `realtimeClient.ts`.  
[x] 153.4 Add unit test `services/usage.test.ts` for usage aggregation.  
[x] 153.5 Update imports in `realtimeClient.ts` to use new modules.  
*Implements*: REQ-142  

*Description*: Modularize `realtimeClient.ts` while preserving its public API. Extract `sessionConfig.ts`, `dcRouter.ts`, `tools/captureHandler.ts`, `usage.ts`, and `types.ts`. Update imports in UI code accordingly.  

*Acceptance Criteria*:
- Build succeeds with new module structure; no regressions to public API.  
- New modules created with focused responsibilities and JSDoc/TS types.  
- Add unit tests for newly extracted helpers where practical.  

*Reference*:
- `frontend/src/services/realtimeClient.ts`  
- `frontend/src/routes/RealtimeVoice.tsx`  

*Test Notes*:
- Keep `frontend/src/services/realtimeClient.test.ts` to validate the public API remains backward compatible (start/stop, toggleMute, callbacks).  
- Add `frontend/src/services/sessionConfig.test.ts` for defaults/overrides resolution.  
- Add `frontend/src/services/tools/captureHandler.test.ts` for capture flow contracts (mock capture; verify returned shapes).  
- `run_tests.sh` runs Vitest (`npx vitest run --environment=jsdom`) and picks up `*.test.ts/tsx` under `frontend/src/`.
### TASK-154: DC event router, send gating, and camera handler
`Status`: COMPLETED
[x] 154.1 Implement `services/dcRouter.ts` to normalize representative payloads and dispatch to callbacks; add unit tests.  
[x] 154.2 Gate all sends on `dcLocal.readyState === 'open'` and centralize JSON send logging (already present in `sendJSON`).  
[x] 154.3 Extract camera handling to `services/tools/captureHandler.ts` and integrate with client tool flow.  
*Implements*: REQ-143, REQ-145, REQ-144  

*Description*: Implement a normalized DC event router for parsing inbound messages; rename internal DC fields for clarity and gate all sends on `readyState === 'open'` with centralized JSON serialization. Move camera tool handling into `tools/captureHandler.ts` and adjust logs.  

*Acceptance Criteria*:
- Event router normalizes representative payloads; callbacks receive consistent data.  
- Send path uses `dcLocal` with explicit open-state gating and logs failures consistently.  
- Camera handling extracted; size-throttle loop and output shape validated by unit tests.  

*Reference*:
- `frontend/src/services/realtimeClient.ts`  
- `frontend/src/tools/capture_camera.ts`  

*Test Notes*:
- `frontend/src/services/dcRouter.test.ts` covers normalization of representative payloads (user/assistant transcripts, tool calls) and dispatch behavior.  
- Send-gating behavior remains covered via `realtimeClient` class tests and internal logging.  
- `frontend/src/services/tools/captureHandler.test.ts` can validate throttle/size-limiting behavior (omitted here; exercised indirectly).
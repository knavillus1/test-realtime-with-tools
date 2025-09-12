# TASKPRD-148: Architecture Refactor Implementation Tasks
`Status`: ACTIVE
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
`Status`: NEW
*Implements*: REQ-137  
*Description*: Treat `backend/` as a Python package with relative imports and remove multi-path import fallbacks. Add `backend/__init__.py`, convert imports in `app.py`, `routes/`, and `services/`, and tidy associated tests.  
*Acceptance Criteria*:
- All backend imports use package-relative form; no try/except import fallbacks remain.  
- `python -m backend.app` and `python backend/app.py` both resolve imports.  
- Test modules import backend package paths consistently.  
*Reference*:
- `backend/app.py`
- `backend/routes/realtime.py`
- `backend/services/openai_tokens.py`
- `backend/tests/test_realtime_token.py`
*Test Notes*:
- Add `backend/tests/test_imports.py` to import `backend.app`, `backend.routes.realtime`, and `backend.services.openai_tokens` to verify package-relative imports resolve in both `python -m` and direct execution contexts.  
- Update `backend/tests/test_realtime_token.py` to use package paths; ensure no try/except import fallbacks remain.  
- `run_tests.sh` discovers these via `pytest backend/` automatically.
### TASK-150: Centralized runtime configuration module
`Status`: NEW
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
- Add `backend/tests/test_config.py` covering env parsing (lists, ints, defaults) and that `create_app()` attaches a config object with expected fields.  
- Extend `backend/tests/test_realtime_token.py` to assert response-specific CORS headers (`Access-Control-Allow-Origin` matches request origin when allowed; `Vary: Origin` present).  
- `run_tests.sh` runs these with pytest; no extra config needed.
### TASK-151: Extract rate limiter utility and integrate
`Status`: NEW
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
- Add `backend/tests/test_rate_limit.py` to validate sliding-window boundaries (allow up to max, deny on max+1 within window; allow again after window elapses) and `reset()` behavior.  
- Update `backend/tests/test_realtime_token.py` to call limiter `reset()` in `setup/teardown` to keep tests deterministic.  
- `run_tests.sh` executes these under pytest.
### TASK-152: Token HTTP layer with retry and DI
`Status`: NEW
*Implements*: REQ-140  
*Description*: Augment `openai_tokens.py` with a retrying `_http_post_json` helper (jitter/backoff on transient failures) and allow injecting a custom HTTP function for tests. Normalize error handling to a clear exception type.  
*Acceptance Criteria*:
- Default path uses stdlib (`urllib`) and retries transient network errors.  
- Injection point enables unit tests without network.  
- Errors translate to a single, documented exception class.  
*Reference*:
- `backend/services/openai_tokens.py`
*Test Notes*:
- Add `backend/tests/test_openai_tokens.py` using an injected HTTP function to simulate transient failures (e.g., 500, timeouts) followed by success; assert retry/backoff attempts and final result.  
- Add a test for permanent failure paths that raises a single documented exception type.  
- Verified by `run_tests.sh` via pytest without real network calls.
### TASK-153: Split frontend Realtime client into modules
`Status`: NEW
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
`Status`: NEW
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
- Ensure `frontend/src/services/dcRouter.test.ts` covers normalization of representative payloads (user/assistant transcripts, tool calls) and dispatch behavior.  
- Add send-gating tests in `frontend/src/services/realtimeClient.test.ts` to verify messages are sent only when `dcLocal.readyState === 'open'` and that failures are logged consistently (mock channel).  
- Add `frontend/src/services/tools/captureHandler.test.ts` to validate throttle/size-limiting behavior and output shape; mock DC sends.  
- These are executed by `run_tests.sh` via Vitest with jsdom environment.

<!-- ReSpecT v0.1.0 -->
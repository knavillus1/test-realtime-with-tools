# PRD-128: Architecture Review and Refactor Plan
`Status`: COMPLETED
`Referenced by`: TASKPRD-148
## Overview
This PRD proposes an architecture-focused refactor to simplify the codebase, improve robustness, reduce duplication, and strengthen maintainability for the Test Realtime with Tools project. It treats ASD-127 as the current, pre-refactor architecture baseline and defines decisions and requirements to implement the suggested improvements across backend (Flask) and frontend (React + Vite + TypeScript) components.

## Technical Considerations
*Language/Frameworks*: Python 3 + Flask (backend), TypeScript + React + Vite (frontend).  
*APIs/Protocols*: WebRTC (audio + DC), HTTP JSON, OpenAI Realtime tokens and session SDP.  
*Environments*: Local development; no persistent storage.  
*Constraints*: Keep secrets server-side; maintain local dev ergonomics; no production infra assumptions.  
*Testing*: Pytest for backend; Vitest + jsdom for frontend.

## Workspace Scope
*Root*: Repository root (this project).  
*Backend Scope*: `backend/` Flask app, realtime blueprint, token service, tests.  
*Frontend Scope*: `frontend/` SPA, Realtime voice client, camera panel, tools, tests.  
*Out of Scope*: Production deployment hardening; non-local auth; databases; non-realtime features.

## Reference Files
- backend/app.py — Flask app factory and blueprint registration
- backend/routes/realtime.py — `/api/realtime/token` with origin allowlist and rate limit
- backend/services/openai_tokens.py — token issuance helper
- backend/tests/test_realtime_token.py — token endpoint tests
- frontend/src/services/realtimeClient.ts — core realtime WebRTC client
- frontend/src/services/realtimeLogger.ts — structured/redacted logging
- frontend/src/components/CameraPanel.tsx — camera lifecycle + UI
- frontend/src/tools/capture_camera.ts — still capture utility
- frontend/src/routes/RealtimeVoice.tsx — demo route and wiring
- frontend/vite.config.ts — dev proxy to backend
- run_tests.sh, startup.sh — orchestration and tests runner

## Architecture

### ADR-129: Backend import structure as a proper package
`Status`: REPLACED
**Context and Problem Statement**  
Multiple try/except fallbacks for import paths exist to support different run modes, increasing complexity and masking import issues.

**Decision Drivers**  
- Consistency across test and dev execution  
- Reduced boilerplate and clearer stacktraces  
- Maintainability and static analysis friendliness

**Considered Options**  
1. Keep multi-path try/except fallbacks  
2. Package `backend/` with consistent relative imports; add `__init__.py` and fix paths  
3. Add sys.path manipulations at runtime

**Decision Outcome**  
Choose option 2: formalize `backend` as a package and use relative imports everywhere.

**Positive Consequences**  
- Cleaner imports and errors; easier linting/type checks  
- Simpler tests; no environment-specific import branches

**Negative Consequences**  
- Minor changes to import lines; small risk of breakage in ad-hoc runs

**Implementation Notes**  
- Add `backend/__init__.py`  
- Convert defensive import try/except to clean relative imports  
- Keep app entry `backend/app.py` stable for `python backend/app.py`
### ADR-130: Centralized runtime configuration module
`Status`: REPLACED
**Context and Problem Statement**  
Environment capture is currently spread across `app.py` and blueprints.

**Decision Drivers**  
- Single source of truth for defaults and env parsing  
- Easier testing by injecting config  
- Clear documentation of allowed env vars

**Considered Options**  
1. Keep env reads inline at usage sites  
2. Introduce `backend/config.py` with a dataclass and loader

**Decision Outcome**  
Choose option 2.

**Positive Consequences**  
- Consistent defaults and easier overrides in tests  
- Simplified request handlers

**Negative Consequences**  
- Small upfront refactor

**Implementation Notes**  
- Dataclass fields: `ALLOWED_ORIGINS`, `REALTIME_RATE_WINDOW_SECONDS`, `REALTIME_RATE_MAX_REQUESTS`, `OPENAI_REALTIME_MODEL`, `OPENAI_API_BASE`.  
- App factory loads config once and stores on `app.config`.
### ADR-131: Extract lightweight, testable rate limiter utility
`Status`: REPLACED
**Context and Problem Statement**  
Rate limiter state and logic live inside the blueprint module and require manual resets.

**Decision Drivers**  
- Encapsulation and reuse  
- Deterministic tests with a resettable state  
- Clear separation of concerns

**Considered Options**  
1. Keep module-global list  
2. Introduce `backend/utils/rate_limit.py` containing a small class

**Decision Outcome**  
Choose option 2.

**Positive Consequences**  
- Cleaner blueprint code; explicit reset hook for tests

**Negative Consequences**  
- Slight increase in files/modules

**Implementation Notes**  
- Provide `SlidingWindowLimiter(window_seconds, max_requests).allow(ip)->bool` plus `reset()`.
### ADR-132: Keep stdlib HTTP for tokens with retries/injection
`Status`: REPLACED
**Context and Problem Statement**  
`urllib.request` is adequate and avoids adding dependencies; clarity and resiliency can be improved.

**Decision Drivers**  
- Avoid new dependencies  
- Improve error handling and resilience  
- Facilitate testing via injection

**Considered Options**  
1. Switch to `requests`/`httpx`  
2. Keep stdlib, add small retry/backoff and allow an injected HTTP function (defaulting to `urllib`)

**Decision Outcome**  
Choose option 2.

**Positive Consequences**  
- No new deps; improved reliability; better testability

**Negative Consequences**  
- Slight complexity in wrapper code

**Implementation Notes**  
- Add retry with jitter on transient network errors; expose `_http_post_json` for DI.
### ADR-133: CORS policy remains response-specific, no credentials
`Status`: REPLACED
**Context and Problem Statement**  
For local dev the token route allows the request origin for the current response and varies on Origin.

**Decision Drivers**  
- Security (no wildcard with credentials)  
- Simplicity for local dev  
- Explicit allowlist via env

**Decision Outcome**  
Keep current approach; explicitly document policy; do not enable credentials.

**Implementation Notes**  
- Ensure `Vary: Origin` is set; surface allowlist in README and config docstring.
### ADR-134: Modularize RealtimeVoiceClient into focused units
`Status`: REPLACED
**Context and Problem Statement**  
`realtimeClient.ts` contains session configuration, DC event parsing, tool handlers, and usage aggregation.

**Decision Drivers**  
- Maintainability and testability  
- Clear separation of concerns  
- Smaller units amenable to unit tests

**Decision Outcome**  
Split into modules while preserving the public class API used by the app.

**Implementation Notes**  
- `sessionConfig.ts`, `dcRouter.ts`, `tools/captureHandler.ts`, `usage.ts`, `types.ts`; keep `RealtimeVoiceClient` as orchestrator.
### ADR-135: Clarify DataChannel roles and send path
`Status`: REPLACED
**Context and Problem Statement**  
`localDC`, `remoteDC`, and `inboundDC` naming is slightly confusing; ensure send path is explicit and safe.

**Decision Outcome**  
Use `dcLocal` for outbound sends, `dcRemote` for inbound events; gate sends on `open` and centralize JSON serialize/send.

**Implementation Notes**  
- Rename internal fields and adjust logs; add focused tests for gating behavior.
### ADR-136: Event parsing router for DC messages
`Status`: REPLACED
**Context and Problem Statement**  
Message handling relies on regex pattern checks scattered through the handler.

**Decision Outcome**  
Introduce a small router that normalizes event types and dispatches to handlers; improve transcript extraction and tool-call assembly.

**Implementation Notes**  
- Centralize shape variations; return consistent callbacks for user/assistant transcript updates and tool events.

## Requirements
### REQ-137: Package backend and clean imports
`Status`: COMPLETED
`Implementing Tasks`: TASK-149 (COMPLETED)
`Covering Tests`: SACC-155 (PASSED),UACC-157 (PASSED)
*Pattern*: Refactor  
*Statement*: The system SHALL treat `backend/` as a Python package with relative imports and remove multi-path import fallbacks.  
*Rationale*: Reduce duplication and error masking; improve maintainability.  
*Fit*: All imports use package-relative form; app and tests run without try/except import fallbacks.  
*Priority*: Must
### REQ-138: Central config module with env parsing
`Status`: COMPLETED
`Implementing Tasks`: TASK-150 (COMPLETED)
`Covering Tests`: SACC-155 (PASSED),UACC-157 (PASSED)
*Pattern*: Refactor  
*Statement*: The system SHALL add `backend/config.py` with a dataclass loader for runtime settings and wire it in `create_app()`.  
*Rationale*: Single source of truth for configuration.  
*Fit*: App reads all listed settings from the config object; tests can override via constructor.  
*Priority*: Must
### REQ-139: Rate limiter utility and tests
`Status`: COMPLETED
`Implementing Tasks`: TASK-151 (COMPLETED)
`Covering Tests`: SACC-155 (PASSED),UACC-157 (PASSED)
*Pattern*: Refactor  
*Statement*: Extract a `SlidingWindowLimiter` to `backend/utils/rate_limit.py` and integrate in the token route with a reset hook for tests.  
*Rationale*: Encapsulation and deterministic tests.  
*Fit*: Unit tests cover allow/deny boundaries and reset; blueprint uses the utility.  
*Priority*: Must
### REQ-140: Token HTTP layer with retry and DI
`Status`: COMPLETED
`Implementing Tasks`: TASK-152 (COMPLETED)
`Covering Tests`: SACC-155 (PASSED),UACC-157 (PASSED)
*Pattern*: Resilience  
*Statement*: Augment the token service with a retrying `_http_post_json` and support injecting a custom HTTP function in tests.  
*Rationale*: Reduce flakiness; maintain stdlib dependency set.  
*Fit*: Retries transient failures; tests inject a stub to simulate responses and errors.  
*Priority*: Should
### REQ-141: Document CORS allowlist policy
`Status`: COMPLETED
`Implementing Tasks`: TASK-150 (COMPLETED)
`Covering Tests`: SACC-155 (PASSED),UACC-157 (PASSED),UACC-158 (PASSED)
*Pattern*: Documentation  
*Statement*: The README SHALL document the response-specific `Access-Control-Allow-Origin` policy, no credentials, and the `ALLOWED_ORIGINS` env.  
*Rationale*: Clarity and safety.  
*Fit*: README updated; behavior unchanged.  
*Priority*: Should
### REQ-142: Split realtime client into modules
`Status`: COMPLETED
`Implementing Tasks`: TASK-153 (COMPLETED)
`Covering Tests`: SACC-156 (PASSED),UACC-157 (PASSED)
*Pattern*: Modularization  
*Statement*: The system SHALL split `realtimeClient.ts` into session config, DC router, tool handlers, usage aggregation, and shared types.  
*Rationale*: Maintainability and targeted testing.  
*Fit*: Original class API preserved; modules unit-tested independently.  
*Priority*: Must
### REQ-143: DC event router with normalized shapes
`Status`: COMPLETED
`Implementing Tasks`: TASK-154 (COMPLETED)
`Covering Tests`: SACC-156 (PASSED),UACC-157 (PASSED)
*Pattern*: Reliability  
*Statement*: Introduce a DC event router that normalizes event types and extracts transcripts/tool args consistently.  
*Rationale*: Reduce brittle regex handling.  
*Fit*: New router tested against representative payloads; existing UI callbacks continue to function.  
*Priority*: Must
### REQ-144: Tool call handler module for camera capture
`Status`: COMPLETED
`Implementing Tasks`: TASK-154 (COMPLETED)
`Covering Tests`: SACC-156 (PASSED),UACC-157 (PASSED)
*Pattern*: Separation of concerns  
*Statement*: Move camera capture tool handling to its own module; keep size limiting and follow-up response nudging.  
*Rationale*: Clarity and testability.  
*Fit*: Unit tests validate size-throttle loop and output shape; DC sends mocked.  
*Priority*: Should
### REQ-145: Clarify DC send path and state gating
`Status`: COMPLETED
`Implementing Tasks`: TASK-154 (COMPLETED)
`Covering Tests`: SACC-156 (PASSED),UACC-157 (PASSED)
*Pattern*: Robustness  
*Statement*: The client SHALL send over `dcLocal` only when `readyState === 'open'` and log/send failures consistently.  
*Rationale*: Reduce send-time errors; clearer logging.  
*Fit*: Tests verify gating and warnings for closed/missing channel.  
*Priority*: Must
### REQ-146: Expand frontend unit tests
`Status`: CANCELLED
*Pattern*: Testing  
*Statement*: Add tests for session update emission, DC event routing/transcripts, tool-call completion, and usage aggregation.  
*Rationale*: Confidence in refactor correctness.  
*Fit*: Vitest suite includes new specs; CI script `run_tests.sh` passes.  
*Priority*: Should
### REQ-147: Documentation updates
`Status`: COMPLETED
`Implementing Tasks`: TASK-150 (COMPLETED)
`Covering Tests`: SACC-155 (PASSED),UACC-157 (PASSED),UACC-158 (PASSED)
*Pattern*: Documentation  
*Statement*: Update README with new config module, environment variables, and refactor notes referencing ASD-127 as pre-refactor baseline.  
*Rationale*: Developer onboarding and clarity.  
*Fit*: README diffs reflect changes; quickstart remains valid.  
*Priority*: Should

## Acceptance Tests
### UACC-157: Dev environment ready and tests runnable
`Status`: PASSED
*Tests*: REQ-137,REQ-138,REQ-139,REQ-140,REQ-141,REQ-142,REQ-143,REQ-144,REQ-145,REQ-147 

**Test Objective:**
Ensure a developer can set up Python and Node environments locally and run backend and frontend test suites successfully after the refactor.

**Prerequisites:**
- macOS/Linux with Python 3.10+ and Node.js 20+
- Git repository cloned and on the PRD-128 branch/state
- Network access to install dependencies

**Test Steps:**
[x] 157.1 Create Python venv and install backend deps
   - Action: `python3 -m venv .venv && source .venv/bin/activate && pip install -r backend/requirements.txt`
   - Expected: Dependencies install without errors.
[x] 157.2 Install frontend dependencies
   - Action: `cd frontend && npm ci`
   - Expected: Node packages install without errors.
[x] 157.3 Run backend unit tests
   - Action: From repo root with venv active: `pytest -q backend`
   - Expected: All tests pass (exit code 0).
[x] 157.4 Run frontend unit tests
   - Action: `cd frontend && npx vitest run --environment=jsdom`
   - Expected: All tests pass (exit code 0; summary lists service tests including dcRouter/usage).
### SACC-155: Backend tests validate refactor and config
`Status`: PASSED
*Tests*: REQ-137,REQ-138,REQ-139,REQ-140,REQ-141,REQ-147 

**Test Objective:**
Verify the backend refactor (package imports), centralized config, rate limiter utility, token HTTP retry/DI, and CORS behavior via targeted pytest modules.

**Prerequisites:**
- UACC-157 completed successfully
- Python venv active with required dependencies installed

**Test Steps:**
[x] 155.1 Verify imports resolve using package paths
   - Action: `pytest -q backend/tests/test_imports.py`
   - Expected: Pass; imports `backend.app`, `backend.routes.realtime`, `backend.services.openai_tokens` succeed.
[x] 155.2 Verify centralized config parsing and app attachment
   - Action: `pytest -q backend/tests/test_config.py`
   - Expected: Pass; env parsing and app config attachment assertions succeed.
[x] 155.3 Verify rate limiter utility behavior
   - Action: `pytest -q backend/tests/test_rate_limit.py`
   - Expected: Pass; boundary and reset tests succeed.
[x] 155.4 Verify token route CORS and token service retry/DI
   - Action: `pytest -q backend/tests/test_realtime_token.py backend/tests/test_openai_tokens.py`
   - Expected: Pass; CORS headers asserted; retry/injection paths covered.
### SACC-156: Frontend tests validate module split and DC routing
`Status`: PASSED
*Tests*: REQ-142,REQ-143,REQ-144,REQ-145 

**Test Objective:**
Confirm the frontend modularization, DC event router normalization, camera capture handler extraction, and send-path gating via Vitest.

**Prerequisites:**
- UACC-157 completed successfully
- Frontend dependencies installed (Node 20+, npm ci completed)

**Test Steps:**
[x] 156.1 Run the Vitest suite
   - Action: `cd frontend && npx vitest run --environment=jsdom`
   - Expected: Exit code 0; tests pass.
[x] 156.2 Verify router and usage tests are included
   - Action: Inspect summary output
   - Expected: Summary lists `src/services/dcRouter.test.ts` and `src/services/usage.test.ts` as executed and passing.
[x] 156.3 Verify realtime client public API remains intact
   - Action: Review results for `realtimeClient.test.ts`
   - Expected: Tests pass confirming start/stop/toggleMute behaviors unaffected.
[x] 156.4 Verify type checks (optional)
   - Action: `cd frontend && npx tsc -p tsconfig.json --noEmit`
   - Expected: No type errors reported.
### UACC-158: Documentation reflects config and CORS policy
`Status`: PASSED
*Tests*: REQ-141,REQ-147 

**Test Objective:**
Confirm that the README documents the centralized config module and response-specific CORS allowlist policy, aligned with the refactor.

**Prerequisites:**
- Repository checked out locally

**Test Steps:**
[x] 158.1 Open README for review
   - Action: Open `README.md` in an editor
   - Expected: Section describing `backend/config.py` (Config dataclass and fields) is present.
[x] 158.2 Confirm CORS allowlist documentation
   - Action: Search README for `ALLOWED_ORIGINS` and CORS
   - Expected: States response-specific `Access-Control-Allow-Origin`, no credentials, and `Vary: Origin` guidance.
[x] 158.3 Verify quickstart remains valid
   - Action: Follow quickstart steps to run backend and frontend locally
   - Expected: Steps are accurate post-refactor (env vars, scripts, proxy).
[x] 158.4 Capture review notes
   - Action: Record any discrepancies or missing fields
   - Expected: No critical gaps; minor edits captured for follow-up.
<!-- ReSpecT v0.1.0 -->
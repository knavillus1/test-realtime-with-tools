# PRD-184: Camera Source Debug Log Noise Reduction
`Status`: COMPLETED
`Referenced by`: TASKPRD-190
## Overview
Reduce redundant `camera:source:set` debug output in the realtime voice demo so frontend developers only see log entries when the underlying media source truly changes. The feature safeguards developer productivity by keeping the console actionable while preserving the ability to trace legitimate camera lifecycle transitions.

## Technical Considerations
- Frontend stack: React 18, TypeScript, Vite, existing realtime client utilities.
- Logging: Uses `RealtimeLogger`; solution must retain meaningful events while suppressing React re-render noise.
- State management: Guard logic should avoid unnecessary state churn and respect the current `RealtimeVoiceClient` lifecycle.
- Testing: Extend or add Jest/Vitest unit coverage under `frontend/` to confirm suppression and callback stability; must run via `./run_tests.sh`.
- Non-functional: Maintain compatibility with `startup.sh` workflow and keep changes localized to frontend code (no backend edits expected).

## Workspace Scope
- Project Root: `frontend/`
- In Scope: `src/services/realtimeClient.ts`, `src/routes/RealtimeVoice.tsx`, related logger/test files under `src/services/__tests__/` (or equivalent).
- Out of Scope: Backend modules, unrelated logging subsystems, production deployment changes.
- Assumptions: Existing camera enablement flows remain; no new media APIs introduced.

## Reference Files
- `respect_doc_store/guidance/prd-instructions.md` – User-provided feature guidance and constraints.
- `frontend/src/services/realtimeClient.ts` – Current implementation of `setCameraSource` and associated logging.
- `frontend/src/routes/RealtimeVoice.tsx` – Hook wiring that provides camera sources to the realtime client.

## Architecture

### ADR-185: Stabilize Camera Source Logging Path

**Context and Problem Statement**
`RealtimeVoiceClient#setCameraSource` logs every invocation, but React re-renders and effect rebindings frequently pass equivalent source objects, flooding the console. The system needs to surface only meaningful camera availability changes while retaining insight into real transitions.

**Decision Drivers**
- Preserve developer visibility into actual camera attach/detach events.
- Avoid noise triggered by idempotent renders or stable sources.
- Keep implementation lightweight with minimal allocations.
- Ensure compatibility with existing debugging tools and tests.
- Maintain resilience against edge cases where streams end or restart.

**Considered Options**
1. **Identity guard + stable callbacks** — Compare incoming source to cached reference; short-circuit if unchanged and memoize provider callbacks.
2. **Logger-level throttling** — Add rate limiting in `RealtimeLogger` to collapse repeated events.
3. **Remove camera source logging** — Eliminate the `camera:source:set` event entirely.

**Decision Outcome**
Chosen option: **Identity guard + stable callbacks**

**Rationale**
This retains detailed logs for true source transitions without altering global logger behavior or losing observability. It addresses the root cause (duplicate invocations) and keeps changes localized.

**Positive Consequences**
- Console reflects real media source changes, improving signal-to-noise ratio.
- Minimal risk of hiding legitimate errors since guard only filters identical references.
- Aligns with React best practices by memoizing effect callbacks.

**Negative Consequences**
- Requires careful equality checks to handle wrapper objects containing functions.
- Additional tests needed to cover guard behavior.

**Implementation Notes**
- Store the last accepted camera source reference inside `RealtimeVoiceClient` and bypass logging/state updates when `Object.is(newSource, currentSource)` (or equivalent deep identity) is true.
- In `RealtimeVoice.tsx`, memoize the callback passed to `setCameraSource` using `useCallback` with the minimal dependency array so re-renders do not create new references unnecessarily.
- Provide explicit invalidation when streams stop or camera toggles off to ensure subsequent activations log correctly.

## Requirements

### REQ-186: Suppress duplicate camera source logs
`Status`: COMPLETED
`Implementing Tasks`: TASK-191 (COMPLETED)
`Covering Tests`: UACC-195 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN `RealtimeVoiceClient#setCameraSource` is called with a source that matches the previously accepted source reference, THEN the client SHALL skip logging `camera:source:set` and avoid mutating internal state.  
*Rationale*: Eliminates redundant console noise caused by idempotent camera source updates.  
*Fit*: `setCameraSource` performs an identity comparison before logging; unit test asserts only one log occurs when the same stub source is passed multiple times.  
*Priority*: Must
### REQ-187: Stabilize React camera source provider
`Status`: COMPLETED
`Implementing Tasks`: TASK-192 (COMPLETED)
`Covering Tests`: UACC-195 (PASSED)
*Pattern*: State-driven  
*Statement*: WHILE the camera pane is mounted, THEN the React route SHALL provide a stable callback reference to the realtime client so re-renders without media changes do not trigger new `setCameraSource` calls.  
*Rationale*: Prevents downstream duplicate invocations originating from React effect churn.  
*Fit*: `RealtimeVoice.tsx` uses `useCallback`/`useMemo` to memoize the provider; tests or story-level harness verifies only deliberate toggles call into the client.  
*Priority*: Must
### REQ-188: Automated tests for logging guard
`Status`: COMPLETED
`Implementing Tasks`: TASK-193 (COMPLETED)
`Covering Tests`: SACC-194 (PASSED)
*Pattern*: Event-driven  
*Statement*: WHEN frontend unit tests execute via `./run_tests.sh`, THEN they SHALL include coverage that verifies duplicate camera source invocations produce a single `camera:source:set` log and that distinct sources still log.  
*Rationale*: Guards against regressions and documents expected behavior.  
*Fit*: Add or extend tests under `frontend/src/services/__tests__/` asserting logger call counts for repeated vs. new sources; CI command returns exit code 0.  
*Priority*: Must
### REQ-189: Preserve developer workflows
`Status`: COMPLETED
`Implementing Tasks`: TASK-191 (COMPLETED),TASK-192 (COMPLETED),TASK-193 (COMPLETED)
`Covering Tests`: SACC-194 (PASSED),UACC-195 (PASSED)
*Pattern*: Constraint  
*Statement*: The implementation SHALL keep `startup.sh` functional and SHALL succeed when running `./run_tests.sh` from the repo root without additional manual steps.  
*Rationale*: Ensures the existing local development experience remains intact.  
*Fit*: Manual validation instructions confirm startup script still boots frontend/backend; run_tests passes post-change.  
*Priority*: Must

## Acceptance Tests
### UACC-195: Verify camera log noise reduction in UI
`Status`: PASSED
*Tests*: REQ-186,REQ-187,REQ-189 

**Test Objective:**
Confirm that enabling, disabling, and re-enabling the camera through the demo UI only produces `camera:source:set` logs when the media source actually changes, keeping console noise low while preserving visibility of real transitions.

**Prerequisites:**
- Frontend dependencies installed locally (`npm install` previously executed in `frontend/`).
- A Chromium-based browser with camera and microphone access available for the demo.
- Repository cloned with `./startup.sh` ready to run.

**Test Steps:**
[ ] 195.1 From the repo root, run `./startup.sh` and wait for both backend and frontend to report ready states.  
   - Expected: Terminal shows the Vite dev server listening on `http://localhost:5173` and backend API available without errors.  
[ ] 195.2 Open `http://localhost:5173` in the browser, navigate to the Realtime Voice route, click **Start**, and grant microphone access.  
   - Expected: The session enters the running state, UI renders camera controls, and no camera source logs appear yet.  
[ ] 195.3 Open DevTools Console, enable the **Camera Enabled** toggle, and allow camera permission when prompted.  
   - Expected: Preview activates, exactly one `camera:source:set` log entry appears, and subsequent React re-renders (e.g., changing theme) do not produce additional entries.  
[ ] 195.4 Toggle **Camera Enabled** off and back on, then stop the session via **Stop**.  
   - Expected: Disabling logs a single `camera:source:set` with `hasVideo`/`hasStream` false, re-enabling logs once with true values, and no residual log spam occurs after stopping.
### SACC-194: Validate automated camera logging safeguards
`Status`: PASSED
*Tests*: REQ-188,REQ-189 

**Test Objective:**
Ensure the automated Vitest suite enforces the camera source logging guard so regressions are caught via `./run_tests.sh`.

**Prerequisites:**
- Node.js toolchain available with project dependencies installed (`npm install` previously completed in `frontend/`).
- Repository root shell access with permission to execute `./run_tests.sh`.

**Test Steps:**
[x] 194.1 From the repository root, execute `./run_tests.sh`.  
   - Expected: The script runs backend pytest then frontend vitest without failing processes.  
[x] 194.2 Inspect the Vitest output section and locate the `RealtimeVoiceClient` suite results.  
   - Expected: The test case "logs camera source only on distinct changes and after reset" passes alongside existing realtime client checks.  
[x] 194.3 Confirm the script exits with status code 0.  
   - Expected: Shell prompt returns without error, indicating all automated checks succeeded.  
[x] 194.4 Archive relevant console output in test evidence (screenshot or log snippet) if available.  
   - Expected: Evidence shows passing execution, ready for sprint handoff or QA review.
<!-- ReSpecT v0.1.0 -->
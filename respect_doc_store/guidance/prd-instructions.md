# PRD Features to implement

## guidelines
- Final implementation should result in functional startup.sh.
- Any code changes should have corresponding unit tests implemented and passing via the primary test harness run script run_tests.sh

## Camera debug messages

Suppress redundant camera status logs in the realtime voice demo so developers only see meaningful debug output when camera availability truly changes. Target users are frontend developers working on the demo who need actionable console feedback without noise.

When the camera is enabled there is a flood of calls to:
```
  setCameraSource(source: { getVideo?: () => HTMLVideoElement | null; getStream?: () => MediaStream | null } | null) {
    this.cameraSource = source
    this.logger.info('camera:source:set', { hasVideo: !!source?.getVideo, hasStream: !!source?.getStream })
  }
```
 - camera:source:set Camera source updates must be emitted only when the underlying stream or video element changes; redundant logs
  triggered solely by React renders are prohibited. (frontend/src/services/realtimeClient.ts:446)
  - Any effect that calls setCameraSource must ensure stable callback identity (e.g., via useCallback) so React re-renders
  don’t generate duplicate camera:source:set events. (frontend/src/routes/RealtimeVoice.tsx:278)
  - Introduce a guard in RealtimeClient#setCameraSource to skip logging when the provided source reference equals the
  current one.

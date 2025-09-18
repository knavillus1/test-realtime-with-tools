# PRD Features to implement

## guidelines
- Final implementation should result in functional startup.sh.
- Any code changes should have corresponding unit tests implemented and passing via the primary test harness run script run_tests.sh

## Token use reporting
Implement functionality in the Panel Meters UI for the Tokens output, which currently has a UI placeholder.

Debug logging shows these metric:
```
[Info] [realtime] [info] 2025-09-18T12:21:31.299Z – "usage:session_totals:final" (realtimeClient.ts, line 123)
Object
audio_in: 1242
audio_out: 670
cached_in: 960
input_tokens: 2892
output_tokens: 888
text_in: 1004
text_out: 218
total_tokens: 3780
Object Prototype
```
Output meter should refect total_tokens for the session in realtime.  Mouse over should pop up a view of the full list of token use.

## Camera debug messages
When the camera is enabled there is a flood of calls to:
```
  setCameraSource(source: { getVideo?: () => HTMLVideoElement | null; getStream?: () => MediaStream | null } | null) {
    this.cameraSource = source
    this.logger.info('camera:source:set', { hasVideo: !!source?.getVideo, hasStream: !!source?.getStream })
  }
```
 - Camera source updates must be emitted only when the underlying stream or video element changes; redundant logs
  triggered solely by React renders are prohibited. (frontend/src/services/realtimeClient.ts:446)
  - Any effect that calls setCameraSource must ensure stable callback identity (e.g., via useCallback) so React re-renders
  don’t generate duplicate camera:source:set events. (frontend/src/routes/RealtimeVoice.tsx:278)
  - Introduce a guard in RealtimeClient#setCameraSource to skip logging when the provided source reference equals the
  current one.

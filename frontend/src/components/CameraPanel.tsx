import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRealtimeLogger } from '../services/realtimeLogger'
import { capture_camera, createThrottledCapture } from '../tools/capture_camera'

export type CameraPermission = 'prompt' | 'granted' | 'denied' | 'unavailable' | 'error'

type Props = {
  enabled: boolean
  latestCapture?: string | null
  debug?: boolean
  onPermissionChange?: (p: CameraPermission) => void
  onCapture?: (dataUrl: string) => void
  onSourceAvailable?: (src: { getVideo: () => HTMLVideoElement | null; getStream: () => MediaStream | null }) => void
  variant?: 'full' | 'preview'
}

export function CameraPanel({ enabled, latestCapture, debug, onPermissionChange, onCapture, onSourceAvailable, variant = 'full' }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [permission, setPermission] = useState<CameraPermission>('prompt')
  const [err, setErr] = useState<string | null>(null)
  const logger = useMemo(() => createRealtimeLogger(!!debug), [debug])
  // Keep onCapture stable within throttled wrapper using a ref
  const onCaptureRef = useRef<typeof onCapture>(onCapture)
  useEffect(() => { onCaptureRef.current = onCapture }, [onCapture])
  const throttledDebugCapture = useMemo(() =>
    createThrottledCapture(async ({ video }) => {
      if (!video) throw new Error('no video')
      const res = await capture_camera({ video, targetWidth: 640, debug: true })
      onCaptureRef.current?.(res.dataUrl)
      return res
    }, { minIntervalMs: 3000 }),
  [])

  // Helper: stop and clear current stream
  const stopStream = () => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        logger.info('camera:tracks:stopped', { tracks: streamRef.current.getTracks().length })
        streamRef.current = null
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null
      }
    } catch {}
  }

  useEffect(() => {
    let cancelled = false
    const updatePerm = (p: CameraPermission) => {
      setPermission(p)
      if (onPermissionChange) onPermissionChange(p)
      logger.info('camera:permission', { state: p })
    }

    const start = async () => {
      setErr(null)
      if (!enabled) {
        updatePerm('prompt')
        stopStream()
        return
      }
      if (!navigator?.mediaDevices?.getUserMedia) {
        updatePerm('unavailable')
        stopStream()
        return
      }
      try {
        logger.debug('camera:getUserMedia:start')
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'user'
          }
        })
        if (cancelled) {
          // If state changed during await, stop acquired tracks immediately
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        updatePerm('granted')
      } catch (e: any) {
        const name = e?.name || ''
        const msg = e?.message || String(e)
        // Treat NotAllowedError as denied permission
        if (/NotAllowedError|Permission/i.test(name + ' ' + msg)) updatePerm('denied')
        else if (/NotFoundError|DevicesNotFound/i.test(name + ' ' + msg)) updatePerm('unavailable')
        else updatePerm('error')
        setErr(msg)
        logger.error('camera:getUserMedia:error', { name, msg })
        stopStream()
      }
    }

    void start()
    return () => {
      cancelled = true
      stopStream()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled])

  // Attach stream to <video> after permission granted and element is mounted
  useEffect(() => {
    const attach = async () => {
      if (!enabled || permission !== 'granted') return
      const v = videoRef.current
      const stream = streamRef.current
      if (!v || !stream) return

      // Some browsers behave better with a stream containing only the video track
      const vt = stream.getVideoTracks()[0]
      const videoOnly = vt ? new MediaStream([vt]) : stream
      v.srcObject = videoOnly
      v.muted = true
      v.setAttribute('muted', 'true')
      v.playsInline = true
      v.setAttribute('playsinline', 'true')

      const waitFor = (ev: keyof HTMLVideoElementEventMap) => new Promise<void>((res) => {
        const handler = () => {
          v.removeEventListener(ev as any, handler as any)
          res()
        }
        v.addEventListener(ev as any, handler as any, { once: true })
      })
      if (v.readyState < 2 /* HAVE_CURRENT_DATA */) {
        await Promise.race([
          waitFor('loadedmetadata'),
          waitFor('canplay'),
          new Promise<void>((r) => setTimeout(r, 300))
        ])
      }
      const tryPlay = async (attempt = 1) => {
        try {
          v.pause()
          try { v.load() } catch {}
          await v.play()
        } catch {}
        if ((!v.videoWidth || !v.videoHeight) && attempt < 3) {
          await new Promise((r) => setTimeout(r, 250 * attempt))
          return tryPlay(attempt + 1)
        }
      }
      await tryPlay()
      logger.info('camera:preview:ready', {
        tracks: stream.getVideoTracks().length,
        settings: stream.getVideoTracks()[0]?.getSettings?.() || undefined,
        readyState: v.readyState,
        videoWidth: v.videoWidth,
        videoHeight: v.videoHeight,
      })
    }
    void attach()
  }, [enabled, permission])

  // Expose current video/stream to parent so tools can access camera
  useEffect(() => {
    if (!onSourceAvailable) return
    onSourceAvailable({
      getVideo: () => videoRef.current,
      getStream: () => streamRef.current,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onSourceAvailable, permission, enabled])

  const Notice = () => {
    if (!enabled) return null
    if (permission === 'prompt') return <p style={{ color: '#666' }}>Camera is enabled. Grant permission to see preview.</p>
    if (permission === 'denied') return <p style={{ color: 'crimson' }}>Camera permission denied. Voice continues without video.</p>
    if (permission === 'unavailable') return <p style={{ color: 'crimson' }}>Camera unavailable on this device/browser.</p>
    if (permission === 'error') return <p style={{ color: 'crimson' }}>Camera error{err ? `: ${err}` : ''}</p>
    return null
  }

  if (variant === 'preview') {
    // Minimal render: only the live <video>. Parent container provides styling.
    return <video ref={videoRef} autoPlay playsInline style={{ width: '100%', height: 320, background: '#000' }} />
  }

  return (
    <div style={{ border: '1px solid #ddd', padding: 12, borderRadius: 8, marginTop: 12 }}>
      <h3 style={{ marginTop: 0 }}>Camera</h3>
      {enabled && permission === 'granted' ? (
        <div style={{ display: 'flex', gap: 16 }}>
          <div>
            <video ref={videoRef} autoPlay playsInline style={{ width: 320, height: 240, background: '#000', borderRadius: 6 }} />
            <div style={{ fontSize: 12, color: '#666', marginTop: 6 }}>Live Preview</div>
            {debug && (
              <div style={{ marginTop: 8 }}>
                <button
                  onClick={async () => {
                    try {
                      if (!videoRef.current) return
                      const res = await capture_camera({ video: videoRef.current, targetWidth: 640, debug: true })
                      onCapture?.(res.dataUrl)
                    } catch (e) {
                      console.error('[realtime] [error] capture:debug', e)
                    }
                  }}
                >
                  Capture Still (Debug)
                </button>
                <button
                  style={{ marginLeft: 8 }}
                  onClick={async () => {
                    try {
                      if (!videoRef.current) return
                      await throttledDebugCapture({ video: videoRef.current })
                    } catch (e) {
                      console.error('[realtime] [error] capture:throttled', e)
                    }
                  }}
                >
                  Capture Throttled (Debug)
                </button>
              </div>
            )}
          </div>
          <div>
            <div style={{ width: 320, minHeight: 240, background: '#f7f7f7', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {latestCapture ? (
                <img src={latestCapture} alt="Most Recent Capture" style={{ maxWidth: '100%', maxHeight: 240, borderRadius: 6 }} />
              ) : (
                <span style={{ color: '#999' }}>No capture yet</span>
              )}
            </div>
            <div style={{ fontSize: 12, color: '#666', marginTop: 6 }}>Most Recent Capture</div>
          </div>
        </div>
      ) : (
        <Notice />
      )}
      {debug && (
        <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
          debug: enabled={String(enabled)} perm={permission} err={err ? err.slice(0, 120) : ''}
        </div>
      )}
    </div>
  )
}

export default CameraPanel

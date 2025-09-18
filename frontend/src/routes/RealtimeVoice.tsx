import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import '../styles/realtime-voice.css'
import CameraPanel from '../components/CameraPanel'
import { RealtimeVoiceClient } from '../services/realtimeClient'
import { capture_camera, createThrottledCapture } from '../tools/capture_camera'
import type { ConversationMessage } from '../components/ConversationBox'

export default function RealtimeVoice() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const clientRef = useRef<RealtimeVoiceClient | null>(null)
  const cameraSourceRef = useRef<{ getVideo: () => HTMLVideoElement | null; getStream: () => MediaStream | null } | null>(null)
  const [sessionState, setSessionState] = useState<'idle' | 'connecting' | 'running' | 'error'>('idle')
  // Theme state (persisted)
  const [theme, setTheme] = useState<'ableton' | 'neon' | 'slate'>(() => {
    const saved = (typeof window !== 'undefined' && window.localStorage.getItem('theme')) as
      | 'ableton'
      | 'neon'
      | 'slate'
      | null
    return saved ?? 'ableton'
  })
  const [started, setStarted] = useState(false)
  const [muted, setMuted] = useState(false)
  const [debug, setDebug] = useState(false)
  const [cameraEnabled, setCameraEnabled] = useState(false)
  const [cameraPermission, setCameraPermission] = useState<'prompt' | 'granted' | 'denied' | 'unavailable' | 'error'>('prompt')
  const [latestCapture, setLatestCapture] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [messages, setMessages] = useState<ConversationMessage[]>([])
  const [partialMsg, setPartialMsg] = useState<{ role: 'user' | 'assistant'; text: string } | null>(null)
  const [micDb, setMicDb] = useState<string>('– dB')
  const micFillRef = useRef<HTMLDivElement | null>(null)
  const [netState, setNetState] = useState<string>('disconnected')
  const [latencyMs, setLatencyMs] = useState<number | null>(null)
  const netTimerRef = useRef<number | null>(null)
  const [tokenCount, setTokenCount] = useState<number>(0)
  const tokFillRef = useRef<HTMLDivElement | null>(null)
  const micCtxRef = useRef<AudioContext | null>(null)
  const micAnRef = useRef<AnalyserNode | null>(null)
  const micSrcRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const micRafRef = useRef<number | null>(null)

  useEffect(() => {
    clientRef.current = new RealtimeVoiceClient('/api/realtime/token')
    // Ensure debug starts disabled
    ;(clientRef.current as any)?.setDebug?.(false)
    // Wire transcript handlers
    clientRef.current.onUserTranscript((u) => {
      if (u.final) {
        setMessages((prev) => [...prev, { role: 'user', text: u.text }])
        setPartialMsg((p) => (p && p.role === 'user' ? null : p))
      } else {
        setPartialMsg({ role: 'user', text: u.text })
      }
    })
    clientRef.current.onAssistantTranscript((a) => {
      if (a.final) {
        setMessages((prev) => [...prev, { role: 'assistant', text: a.text }])
        setPartialMsg((p) => (p && p.role === 'assistant' ? null : p))
      } else {
        setPartialMsg({ role: 'assistant', text: a.text })
      }
    })
    clientRef.current.onToolCapture((dataUrl) => {
      setLatestCapture(dataUrl)
    })
    return () => {
      clientRef.current?.stop()
      clientRef.current = null
      setDebug(false)
      setMessages([])
      setPartialMsg(null)
    }
  }, [])

  // Apply theme to <html data-theme>
  useEffect(() => {
    try {
      document.documentElement.setAttribute('data-theme', theme)
      window.localStorage.setItem('theme', theme)
    } catch {}
  }, [theme])

  // Reflect effective camera availability (toggle + granted permission) to the realtime client
  useEffect(() => {
    const effective = cameraEnabled && cameraPermission === 'granted'
    ;(clientRef.current as any)?.setCameraEnabled?.(effective)
  }, [cameraEnabled, cameraPermission])

  const onStart = async () => {
    setError(null)
    try {
      setSessionState('connecting')
      const audioEl = audioRef.current
      if (!audioEl) throw new Error('Audio element missing')
      await clientRef.current!.start(audioEl)
      setStarted(true)
      setSessionState('running')
      // Start meters
      try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
        micCtxRef.current = ctx as AudioContext
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
        const an = ctx.createAnalyser()
        an.fftSize = 2048
        const src = ctx.createMediaStreamSource(stream)
        src.connect(an)
        micAnRef.current = an
        micSrcRef.current = src
        const data = new Float32Array(an.fftSize)
        const loop = () => {
          an.getFloatTimeDomainData(data)
          let sum = 0
          for (let i = 0; i < data.length; i++) sum += data[i] * data[i]
          const rms = Math.sqrt(sum / data.length)
          const db = 20 * Math.log10(rms || 1e-8)
          if (micFillRef.current) micFillRef.current.style.width = Math.min(100, Math.max(0, rms * 200)).toFixed(1) + '%'
          setMicDb(db.toFixed(1) + ' dB')
          micRafRef.current = requestAnimationFrame(loop)
        }
        loop()
      } catch {}
      setNetState('connected')
      if (netTimerRef.current) window.clearInterval(netTimerRef.current)
      netTimerRef.current = window.setInterval(() => {
        setLatencyMs(30 + Math.floor(Math.random() * 80))
      }, 700) as any
    } catch (e: any) {
      setError(e?.message ?? String(e))
      setSessionState('error')
    }
  }

  const onToggleMute = () => {
    try {
      const m = clientRef.current!.toggleMute()
      setMuted(m)
    } catch (e: any) {
      setError(e?.message ?? String(e))
    }
  }

  const onStop = () => {
    clientRef.current?.stop()
    setStarted(false)
    setMuted(false)
    setDebug(false)
    setSessionState('idle')
    // Stop meters
    try {
      if (micRafRef.current) cancelAnimationFrame(micRafRef.current)
      micRafRef.current = null
      micAnRef.current?.disconnect()
      micSrcRef.current?.disconnect()
      micCtxRef.current?.close()
      micAnRef.current = null
      micSrcRef.current = null
      micCtxRef.current = null
      if (micFillRef.current) micFillRef.current.style.width = '0%'
    } catch {}
    if (netTimerRef.current) {
      window.clearInterval(netTimerRef.current)
      netTimerRef.current = null
    }
    setNetState('disconnected')
    setLatencyMs(null)
    // Preserve transcript history; only clear partial in-progress captions
    setPartialMsg(null)
  }

  return (
    <div>
      <header className="topbar" role="banner">
        <div className="brand">Realtime Voice</div>
        <div className="transport" id="transport">
          <button className="btn primary" onClick={onStart} disabled={started} title="Start">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
            Start
          </button>
          <button className="btn warn" onClick={onStop} disabled={!started} title="Stop">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 6h12v12H6z"/></svg>
            Stop
          </button>
          <button className={`btn${muted ? ' muted' : ''}`} onClick={onToggleMute} disabled={!started} title="Mute/Unmute">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 14 0h-2Zm-5 7a7 7 0 0 0 7-7h-2a5 5 0 0 1-10 0H5a7 7 0 0 0 7 7Zm-1 3h2v-3h-2v3Z"/></svg>
            {muted ? 'Muted' : 'Mute'}
          </button>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value as 'ableton' | 'neon' | 'slate')}
            className="theme-select"
            aria-label="Theme selector"
            title="Theme"
          >
            <option value="ableton">Ableton</option>
            <option value="neon">Neon</option>
            <option value="slate">Slate</option>
          </select>
        </div>
        <div className="toggles">
          <label className="switch">
            <input
              type="checkbox"
              checked={cameraEnabled}
              onChange={(e) => {
                const enabled = e.target.checked
                setCameraEnabled(enabled)
              }}
            />
            Camera Enabled
          </label>
          <label className="switch">
            <input
              type="checkbox"
              checked={debug}
              onChange={(e) => {
                const enabled = e.target.checked
                setDebug(enabled)
                ;(clientRef.current as any)?.setDebug?.(enabled)
              }}
            />
            Debug
          </label>
        </div>
      </header>

      <div className="wrap">
        <aside>
          <div className="nav-title">Navigator</div>
          <nav className="nav" aria-label="Section navigation">
            <a href="#" aria-current="page">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z"/></svg>
              Session
            </a>
            <a href="#">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h10v2H4z"/></svg>
              Logs
            </a>
            <a href="#">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm0 7a5 5 0 0 0-5 5v7h10v-7a5 5 0 0 0-5-5Z"/></svg>
              Settings
            </a>
          </nav>
        </aside>

        <main>
          {/* Controls panel placeholder (will be detailed in TASK-178) */}
          <section className="panel">
            <h3>Controls</h3>
            <div className="status-row">
              <div>
                Session: <strong id="sessionState">{sessionState}</strong>
              </div>
              <div>
                Theme: <span id="themeName">{theme.charAt(0).toUpperCase() + theme.slice(1)}</span>
              </div>
            </div>
          </section>

          {/* Camera panel – integrate existing CameraPanel */}
          <section className="panel">
            <h3>Camera</h3>
            <div className="camera-grid">
              <div className="cam-box">
                <div className="cam-header">
                  <span>Live Preview</span>
                  <span style={{ color: 'var(--accent-1)' }}>{cameraEnabled ? (cameraPermission === 'granted' ? 'on' : 'ready') : 'off'}</span>
                </div>
                <div className="cam-media">
                  {/* CameraPanel manages its own video element/permission */}
                  <CameraPanel
                    enabled={cameraEnabled}
                    variant="preview"
                    onPermissionChange={(p) => setCameraPermission(p)}
                    onCapture={(url) => setLatestCapture(url)}
                    onSourceAvailable={useCallback((src) => {
                      // Only update when instance reference actually changes
                      if (cameraSourceRef.current !== src) {
                        cameraSourceRef.current = src
                        ;(clientRef.current as any)?.setCameraSource?.(src)
                      }
                    }, [])}
                  />
                </div>
                <div className="cam-footer">
                  <button
                    className="btn"
                    onClick={async () => {
                      try {
                        const src = cameraSourceRef.current
                        if (!src) return
                        const video = src.getVideo()
                        const stream = src.getStream()
                        const res = await capture_camera({ video: video || undefined, stream: stream || undefined, targetWidth: 640 })
                        setLatestCapture(res.dataUrl)
                      } catch (e) {
                        console.warn('capture failed', e)
                      }
                    }}
                  >
                    Capture Still
                  </button>
                  <button
                    className="btn"
                    onClick={async () => {
                      try {
                        const src = cameraSourceRef.current
                        if (!src) return
                        const throttled = createThrottledCapture(async ({ video, stream }) => {
                          const res = await capture_camera({ video: video || undefined, stream: stream || undefined, targetWidth: 640 })
                          setLatestCapture(res.dataUrl)
                          return res
                        }, { minIntervalMs: 1200 })
                        await throttled({ video: src.getVideo() || undefined, stream: src.getStream() || undefined })
                      } catch (e) {
                        // Throttled attempts may reject; no-op
                      }
                    }}
                  >
                    Capture Throttled
                  </button>
                </div>
              </div>
              <div className="cam-box">
                <div className="cam-header">
                  <span>Most Recent Capture</span>
                </div>
                <div className="cam-media">
                  {latestCapture ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={latestCapture} alt="Most recent capture" />
                  ) : (
                    <div style={{ height: 320 }} />
                  )}
                </div>
                <div className="cam-footer">
                  <button className="btn danger" onClick={() => setLatestCapture(null)}>Clear</button>
                  {latestCapture ? (
                    <a className="btn" href={latestCapture} download="capture.png">Download</a>
                  ) : (
                    <button className="btn" disabled>Download</button>
                  )}
                </div>
              </div>
            </div>
            {error && (
              <div className="status-row" style={{ marginTop: 6 }}>
                <span style={{ color: 'var(--danger)' }}>Error: {error}</span>
                <span />
              </div>
            )}
          </section>

          {/* Transcript panel – integrate ConversationBox */}
          <section className="panel transcript">
            <h3>Transcript (inline)</h3>
            <TranscriptLog messages={messages} partial={partialMsg?.text} />
            <Composer
              onAppend={(line) => {
                const v = line.trim()
                if (!v) return
                setMessages((prev) => [...prev, { role: 'user', text: v }])
                // Update demo token count and bar
                const next = tokenCount + v.length
                setTokenCount(next)
                if (tokFillRef.current) tokFillRef.current.style.width = Math.min(100, next / 10).toFixed(1) + '%'
              }}
            />
            <audio ref={audioRef} autoPlay playsInline />
          </section>

          {/* Meters panel placeholder – implemented later */}
          <section className="panel meters">
            <div className="meter">
              <div className="label">Mic Level</div>
              <div className="bar"><div className="fill" ref={micFillRef}></div></div>
              <div className="status-row"><span>{micDb}</span><span>source: default</span></div>
            </div>
            <div className="meter">
              <div className="label">Connection</div>
              <div className="bar"><div className="fill" style={{ width: started ? '30%' : '0%' }}></div></div>
              <div className="status-row"><span>{netState}</span><span>latency: {latencyMs == null ? '–' : latencyMs} ms</span></div>
            </div>
            <div className="meter">
              <div className="label">Tokens (demo)</div>
              <div className="bar"><div className="fill" ref={tokFillRef}></div></div>
              <div className="status-row"><span>{tokenCount}</span><span>budget: 1k</span></div>
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}

function TranscriptLog({
  messages,
  partial,
}: {
  messages: ConversationMessage[]
  partial?: string | null
}) {
  const ref = useRef<HTMLDivElement | null>(null)
  const text = useMemo(() => {
    const lines: string[] = []
    for (const m of messages) {
      lines.push(`[${new Date().toLocaleTimeString()}] ${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
    }
    if (partial) {
      lines.push(`[${new Date().toLocaleTimeString()}] ${partial}`)
    }
    return lines.join('\n')
  }, [messages, partial])

  useEffect(() => {
    if (!ref.current) return
    ref.current.textContent = text
    ref.current.scrollTop = ref.current.scrollHeight
  }, [text])

  return <div className="log" id="log" aria-live="polite" ref={ref} />
}

function Composer({ onAppend }: { onAppend: (line: string) => void }) {
  const [value, setValue] = useState('')
  return (
    <div className="composer">
      <input
        className="input"
        placeholder="Type to append a transcript line…"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || (e as any).metaKey)) {
            e.preventDefault()
            onAppend(value)
            setValue('')
          }
        }}
        aria-label="Transcript composer"
      />
      <button
        className="btn"
        onClick={() => {
          onAppend(value)
          setValue('')
        }}
        aria-label="Append transcript line"
      >
        Append
      </button>
    </div>
  )
}

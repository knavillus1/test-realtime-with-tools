import { useEffect, useRef, useState } from 'react'
import CameraPanel from '../components/CameraPanel'
import { RealtimeVoiceClient } from '../services/realtimeClient'
import { ConversationBox, ConversationMessage } from '../components/ConversationBox'

export default function RealtimeVoice() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const clientRef = useRef<RealtimeVoiceClient | null>(null)
  const [started, setStarted] = useState(false)
  const [muted, setMuted] = useState(false)
  const [debug, setDebug] = useState(false)
  const [cameraEnabled, setCameraEnabled] = useState(false)
  const [cameraPermission, setCameraPermission] = useState<'prompt' | 'granted' | 'denied' | 'unavailable' | 'error'>('prompt')
  const [latestCapture, setLatestCapture] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [messages, setMessages] = useState<ConversationMessage[]>([])
  const [partialMsg, setPartialMsg] = useState<{ role: 'user' | 'assistant'; text: string } | null>(null)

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

  // Reflect effective camera availability (toggle + granted permission) to the realtime client
  useEffect(() => {
    const effective = cameraEnabled && cameraPermission === 'granted'
    ;(clientRef.current as any)?.setCameraEnabled?.(effective)
  }, [cameraEnabled, cameraPermission])

  const onStart = async () => {
    setError(null)
    try {
      const audioEl = audioRef.current
      if (!audioEl) throw new Error('Audio element missing')
      await clientRef.current!.start(audioEl)
      setStarted(true)
    } catch (e: any) {
      setError(e?.message ?? String(e))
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
    // Preserve transcript history; only clear partial in-progress captions
    setPartialMsg(null)
  }

  return (
    <div style={{ fontFamily: 'sans-serif', padding: 24 }}>
      <h1>Realtime Voice</h1>
      <p>Start requires a user gesture to enable the mic and audio playback.</p>
      <div style={{ display: 'flex', gap: 12, marginBottom: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <button onClick={onStart} disabled={started}>Start</button>
        <button onClick={onToggleMute} disabled={!started}>{muted ? 'Unmute' : 'Mute'}</button>
        <button onClick={onStop} disabled={!started}>Stop</button>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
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
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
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
      {error && <p style={{ color: 'crimson' }}>Error: {error}</p>}
      <audio ref={audioRef} autoPlay playsInline />
      {/* Camera panel shown when enabled. Live preview appears once permission is granted inside the panel. */}
      <div>
        <CameraPanel
          enabled={cameraEnabled}
          latestCapture={latestCapture}
          debug={debug}
          onPermissionChange={(p) => setCameraPermission(p)}
          onCapture={(url) => setLatestCapture(url)}
          onSourceAvailable={(src) => {
            ;(clientRef.current as any)?.setCameraSource?.(src)
          }}
        />
      </div>
      <ConversationBox
        messages={messages}
        partial={partialMsg || undefined}
        onClear={() => {
          setMessages([])
          setPartialMsg(null)
        }}
      />
    </div>
  )
}

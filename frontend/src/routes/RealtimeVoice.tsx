import { useEffect, useRef, useState } from 'react'
import { RealtimeVoiceClient } from '../services/realtimeClient'

export default function RealtimeVoice() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const clientRef = useRef<RealtimeVoiceClient | null>(null)
  const [started, setStarted] = useState(false)
  const [muted, setMuted] = useState(false)
  const [debug, setDebug] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    clientRef.current = new RealtimeVoiceClient('/api/realtime/token')
    // Ensure debug starts disabled
    ;(clientRef.current as any)?.setDebug?.(false)
    return () => {
      clientRef.current?.stop()
      clientRef.current = null
      setDebug(false)
    }
  }, [])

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
  }

  return (
    <div style={{ fontFamily: 'sans-serif', padding: 24 }}>
      <h1>Realtime Voice</h1>
      <p>Start requires a user gesture to enable the mic and audio playback.</p>
      <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
        <button onClick={onStart} disabled={started}>Start</button>
        <button onClick={onToggleMute} disabled={!started}>{muted ? 'Unmute' : 'Mute'}</button>
        <button onClick={onStop} disabled={!started}>Stop</button>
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
    </div>
  )
}

// Minimal client to demo OpenAI Realtime over WebRTC using an ephemeral token
// fetched from the backend. Falls back to plain WebRTC without requiring
// external SDKs. The backend endpoint must return { token, model, api_base }.
import { createRealtimeLogger } from './realtimeLogger'

// Usage metrics as reported by response.completed/done events
export type Usage = {
  input_tokens?: number
  output_tokens?: number
  total_tokens?: number
  input_token_details?: { text_tokens?: number; audio_tokens?: number; cached_tokens?: number }
  output_token_details?: { text_tokens?: number; audio_tokens?: number }
}

export type TokenResponse = {
  token: string
  model: string
  api_base?: string
  expires_at?: number
}

export class RealtimeVoiceClient {
  private pc: RTCPeerConnection | null = null
  private localStream: MediaStream | null = null
  private remoteStream: MediaStream | null = null
  private audioEl: HTMLAudioElement | null = null
  private muted = false
  private debugEnabled = false
  private logger = createRealtimeLogger(false)
  private statsTimer: number | null = null
  private inboundDC: RTCDataChannel | null = null
  private localDC: RTCDataChannel | null = null
  private remoteDC: RTCDataChannel | null = null
  private sessionUpdateRequested = false
  private usageReporter: ((responseId: string, usage: Usage) => void) | null = null
  private sessionTotals = {
    input_tokens: 0,
    output_tokens: 0,
    total_tokens: 0,
    audio_in: 0,
    audio_out: 0,
    text_in: 0,
    text_out: 0,
    cached_in: 0,
  }
  private onUserTranscriptCb: ((update: { text: string; final: boolean }) => void) | null = null
  private onAssistantTranscriptCb: ((update: { text: string; final: boolean }) => void) | null = null

  constructor(private tokenUrl: string = "/api/realtime/token") {}

  async fetchToken(): Promise<TokenResponse> {
    this.logger.debug('token:fetch:start', { url: this.tokenUrl })
    const r = await fetch(this.tokenUrl, { method: "GET" })
    if (!r.ok) {
      this.logger.error('token:fetch:fail', { status: r.status })
      throw new Error(`Token HTTP ${r.status}`)
    }
    const json = (await r.json()) as TokenResponse
    this.logger.info('token:fetch:ok', { token: this.logger.redactToken(json.token), model: json.model })
    return json
  }

  async start(audioEl: HTMLAudioElement) {
    if (this.pc) throw new Error("Session already started")
    this.audioEl = audioEl

    // User gesture should call this: ask for mic
    try {
      this.logger.debug('gum:start')
      this.localStream = await navigator.mediaDevices.getUserMedia({ audio: true })
      this.logger.info('gum:ok', { tracks: this.localStream.getAudioTracks().length })
    } catch (e) {
      this.logger.error('gum:fail', e)
      throw e
    }

    const { token, model, api_base } = await this.fetchToken()
    const apiBase = (api_base || "https://api.openai.com").replace(/\/$/, "")

    const pc = new RTCPeerConnection()
    this.logger.info('pc:create')
    this.pc = pc

    // Attach local mic track
    for (const track of this.localStream.getAudioTracks()) {
      pc.addTrack(track, this.localStream)
      this.logger.debug('pc:addTrack', { kind: track.kind, label: track.label })
    }

    pc.ontrack = (e) => {
      // Remote audio
      this.remoteStream = e.streams[0]
      this.logger.info('pc:ontrack', { streams: e.streams.length })
      if (this.audioEl) {
        this.audioEl.srcObject = this.remoteStream
        void this.audioEl.play().catch(() => {/* user gesture policy */})
      }
    }

    // Log inbound data channel messages (Realtime API emits events over WebRTC DC)
    pc.ondatachannel = (ev) => this.attachDataChannel(ev.channel, 'remote')

    // Proactively create a data channel before offer so it's negotiated
    try {
      if (typeof (pc as any).createDataChannel === 'function') {
        const localCh: RTCDataChannel = (pc as any).createDataChannel('oai-events')
        this.attachDataChannel(localCh, 'local')
      }
    } catch (e) {
      this.logger.warn('dc:create:warn', e)
    }

    // Create SDP offer
    this.logger.debug('sdp:offer:create:start')
    const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: false })
    this.logger.debug('sdp:offer:create:ok', { sdp: this.logger.sdpSummary(offer.sdp || '') })
    this.logger.debug('sdp:setLocalDescription:start')
    await pc.setLocalDescription(offer)
    this.logger.info('sdp:setLocalDescription:ok')

    // Exchange SDP with OpenAI Realtime
    const url = `${apiBase}/v1/realtime?model=${encodeURIComponent(model)}`
    this.logger.debug('sdp:exchange:post:start', { url, model })
    const sdpRes = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/sdp",
      },
      body: offer.sdp ?? "",
    })
    if (!sdpRes.ok) throw new Error(`SDP exchange failed: HTTP ${sdpRes.status}`)
    const answerSdp = await sdpRes.text()
    this.logger.debug('sdp:exchange:post:ok', { status: sdpRes.status, sdp: this.logger.sdpSummary(answerSdp) })
    this.logger.debug('sdp:setRemoteDescription:start')
    await pc.setRemoteDescription({ type: "answer", sdp: answerSdp })
    this.logger.info('sdp:setRemoteDescription:ok')

    // Start periodic stats logging when debug is enabled
    this.startStatsLogging()

    // Request session transcription + VAD configuration once signaling is established
    this.requestSessionUpdate()
  }

  toggleMute() {
    this.muted = !this.muted
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach((t) => (t.enabled = !this.muted))
    }
    this.logger.info('mute:toggled', { muted: this.muted })
    return this.muted
  }

  stop() {
    this.logger.info('session:stop')
    // Log final session totals for visibility
    this.logger.info('usage:session_totals:final', { ...this.sessionTotals })
    if (this.pc) {
      this.pc.close()
      this.pc = null
    }
    if (this.inboundDC) {
      try { this.inboundDC.close() } catch {}
      this.inboundDC = null
    }
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop())
      this.localStream = null
    }
    if (this.remoteStream) {
      this.remoteStream.getTracks().forEach((t) => t.stop())
      this.remoteStream = null
    }
    if (this.audioEl) {
      this.audioEl.srcObject = null
    }
    this.stopStatsLogging()
  }
  setDebug(enabled: boolean) {
    this.debugEnabled = !!enabled
    this.logger = createRealtimeLogger(this.debugEnabled)
    this.logger.info('debug:set', { enabled: this.debugEnabled })
    if (this.debugEnabled) this.startStatsLogging()
    else this.stopStatsLogging()
  }

  // Optional: allows app to report usage server-side
  setUsageReporter(fn: (responseId: string, usage: Usage) => void) {
    this.usageReporter = fn
  }

  private startStatsLogging() {
    if (!this.debugEnabled) return
    if (!this.pc) return
    if (this.statsTimer != null) return
    // Throttle to every 2s for readability
    const pc = this.pc
    const tick = async () => {
      try {
        if (!this.debugEnabled || !this.pc) return
        // Some environments (tests) may not implement getStats
        // @ts-ignore
        if (typeof pc.getStats !== 'function') return
        const report = await pc.getStats()
        let outbound = { bytesSent: 0, packetsSent: 0 }
        let inbound = { bytesReceived: 0, packetsReceived: 0, jitter: undefined as number | undefined }
        let rtt: number | undefined
        report.forEach((s: any) => {
          if (s.type === 'inbound-rtp' && s.kind === 'audio') {
            inbound.bytesReceived += s.bytesReceived || 0
            inbound.packetsReceived += s.packetsReceived || 0
            if (typeof s.jitter === 'number') inbound.jitter = s.jitter
          }
          if (s.type === 'outbound-rtp' && s.kind === 'audio') {
            outbound.bytesSent += s.bytesSent || 0
            outbound.packetsSent += s.packetsSent || 0
          }
          if (s.type === 'remote-inbound-rtp' && typeof s.roundTripTime === 'number') {
            rtt = s.roundTripTime
          }
        })
        this.logger.debug('stats:audio', { inbound, outbound, rtt })
      } catch (e) {
        this.logger.error('stats:error', e)
      }
    }
    // @ts-ignore setInterval type compat across envs
    this.statsTimer = setInterval(tick, 2000) as unknown as number
  }

  private stopStatsLogging() {
    if (this.statsTimer != null) {
      clearInterval(this.statsTimer as unknown as number)
      this.statsTimer = null
    }
  }

  private attachDataChannel(ch: RTCDataChannel, origin: 'local' | 'remote') {
    // Track channels distinctly for clarity
    if (origin === 'local') {
      this.localDC = ch
    } else {
      this.remoteDC = ch
    }
    this.inboundDC = ch
    ch.onopen = () => {
      this.logger.info('dc:open', { label: ch.label, id: (ch as any).id, origin })
      // If we already requested session update, try to send now when local channel opens
      if (origin === 'local' && this.sessionUpdateRequested) {
        this.sendJSON({
          type: 'session.update',
          session: {
            input_audio_transcription: { model: 'whisper-1' },
            turn_detection: { type: 'server_vad' },
          },
        })
      }
    }
    ch.onmessage = (mev) => {
      try {
        if (typeof mev.data === 'string') {
          try {
            const obj = JSON.parse(mev.data)
            const type = (obj && (obj.type || obj.event || obj.kind)) || 'json'
            const role = (obj && obj.role) || (obj && obj.response && obj.response.role) || undefined
            const id = obj && (obj.id || obj.response_id)
            const delta = obj && (obj.delta || obj.content || obj.response_delta)
            const size = typeof delta === 'string' ? delta.length : Array.isArray(delta) ? delta.length : (delta ? 1 : 0)
            this.logger.debug('dc:msg', { type, role, id, size })

            // USER transcript partials/final (handle multiple event shapes)
            if (/audio_transcription/.test(type)) {
              const isDelta = /\.delta$/.test(type)
              const isFinal = /(completed|done|final)$/.test(type) || /audio_transcription\.done$/.test(type)
              // Try common fields in priority order
              const candidate =
                (isDelta ? (obj && (obj.delta || obj.partial)) : undefined) ||
                obj?.transcript ||
                obj?.item?.transcript ||
                obj?.item?.content?.[0]?.transcript ||
                obj?.item?.content?.find?.((c: any) => typeof c?.transcript === 'string')?.transcript ||
                obj?.item?.content?.find?.((c: any) => typeof c?.text === 'string')?.text
              if (typeof candidate === 'string' && this.onUserTranscriptCb) {
                this.onUserTranscriptCb({ text: candidate, final: !!isFinal })
              }
            }

            // ASSISTANT transcript partials/final
            if (type === 'response.audio_transcript.delta') {
              const d = obj && obj.delta
              if (typeof d === 'string' && this.onAssistantTranscriptCb) {
                this.onAssistantTranscriptCb({ text: d, final: false })
              }
            }
            if (type === 'response.audio_transcript.done') {
              const t = obj && obj.transcript
              if (typeof t === 'string' && this.onAssistantTranscriptCb) {
                this.onAssistantTranscriptCb({ text: t, final: true })
              }
            }

            if (type === 'response.completed' || type === 'response.done') {
              const respId = (obj && obj.response && obj.response.id) || id
              const usage: Usage | undefined = obj && obj.response && obj.response.usage
              if (usage) this.handleUsage(respId as string, usage)
              else this.logger.debug('usage:missing_on_completion', { id: respId })
            }
          } catch {
            const str = mev.data as string
            this.logger.debug('dc:msg:text', { len: str.length, head: str.slice(0, 200) })
          }
        } else if (mev.data instanceof ArrayBuffer) {
          this.logger.debug('dc:msg:bin', { bytes: (mev.data as ArrayBuffer).byteLength })
        } else {
          this.logger.debug('dc:msg:other', { kind: typeof mev.data })
        }
      } catch (e) {
        this.logger.error('dc:msg:error', e)
      }
    }
    ch.onclose = () => this.logger.info('dc:close', { label: ch.label })
    ch.onerror = (e) => this.logger.error('dc:error', e)
  }

  private sendJSON(obj: any) {
    try {
      const ch = this.localDC
      if (!ch) {
        this.logger.warn('dc:send:missing_local_channel')
        return
      }
      if (ch.readyState !== 'open') {
        this.logger.warn('dc:send:not_open', { state: ch.readyState })
        return
      }
      ch.send(JSON.stringify(obj))
      this.logger.debug('dc:send:ok', { type: obj?.type })
    } catch (e) {
      this.logger.error('dc:send:error', e)
    }
  }

  private requestSessionUpdate() {
    this.sessionUpdateRequested = true
    // Attempt immediate send if channel open, otherwise onopen handler will send
    try {
      if (this.localDC && this.localDC.readyState === 'open') {
        this.sendJSON({
          type: 'session.update',
          session: {
            input_audio_transcription: { model: 'whisper-1' },
            turn_detection: { type: 'server_vad' },
          },
        })
      }
    } catch (e) {
      this.logger.error('session.update:send:error', e)
    }
  }

  // UI subscribes to transcript updates
  onUserTranscript(fn: (update: { text: string; final: boolean }) => void) {
    this.onUserTranscriptCb = fn
  }
  onAssistantTranscript(fn: (update: { text: string; final: boolean }) => void) {
    this.onAssistantTranscriptCb = fn
  }

  private handleUsage(responseId: string, u: Usage) {
    const id = u.input_token_details || {}
    const od = u.output_token_details || {}
    // Accumulate session totals
    this.sessionTotals.input_tokens += u.input_tokens ?? 0
    this.sessionTotals.output_tokens += u.output_tokens ?? 0
    // Some runtimes may omit total_tokens; compute fallback
    const computedTotal = (u.input_tokens ?? 0) + (u.output_tokens ?? 0)
    this.sessionTotals.total_tokens += u.total_tokens ?? computedTotal
    this.sessionTotals.audio_in += (id as any).audio_tokens ?? 0
    this.sessionTotals.text_in += (id as any).text_tokens ?? 0
    this.sessionTotals.cached_in += (id as any).cached_tokens ?? 0
    this.sessionTotals.audio_out += (od as any).audio_tokens ?? 0
    this.sessionTotals.text_out += (od as any).text_tokens ?? 0

    this.logger.info('usage:response', {
      responseId,
      usage: {
        input_tokens: u.input_tokens ?? 0,
        output_tokens: u.output_tokens ?? 0,
        total_tokens: u.total_tokens ?? computedTotal,
        input_token_details: {
          text_tokens: (id as any).text_tokens ?? 0,
          audio_tokens: (id as any).audio_tokens ?? 0,
          cached_tokens: (id as any).cached_tokens ?? 0,
        },
        output_token_details: {
          text_tokens: (od as any).text_tokens ?? 0,
          audio_tokens: (od as any).audio_tokens ?? 0,
        },
      },
    })
    this.logger.info('usage:session_totals', { ...this.sessionTotals })

    if (this.usageReporter) {
      try { this.usageReporter(responseId, u) } catch (e) { this.logger.error('usage:report:error', e) }
    }
  }
}

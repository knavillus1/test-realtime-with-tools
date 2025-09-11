// Minimal client to demo OpenAI Realtime over WebRTC using an ephemeral token
// fetched from the backend. Falls back to plain WebRTC without requiring
// external SDKs. The backend endpoint must return { token, model, api_base }.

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

  constructor(private tokenUrl: string = "/api/realtime/token") {}

  async fetchToken(): Promise<TokenResponse> {
    const r = await fetch(this.tokenUrl, { method: "GET" })
    if (!r.ok) throw new Error(`Token HTTP ${r.status}`)
    return (await r.json()) as TokenResponse
  }

  async start(audioEl: HTMLAudioElement) {
    if (this.pc) throw new Error("Session already started")
    this.audioEl = audioEl

    // User gesture should call this: ask for mic
    this.localStream = await navigator.mediaDevices.getUserMedia({ audio: true })

    const { token, model, api_base } = await this.fetchToken()
    const apiBase = (api_base || "https://api.openai.com").replace(/\/$/, "")

    const pc = new RTCPeerConnection()
    this.pc = pc

    // Attach local mic track
    for (const track of this.localStream.getAudioTracks()) {
      pc.addTrack(track, this.localStream)
    }

    pc.ontrack = (e) => {
      // Remote audio
      this.remoteStream = e.streams[0]
      if (this.audioEl) {
        this.audioEl.srcObject = this.remoteStream
        void this.audioEl.play().catch(() => {/* user gesture policy */})
      }
    }

    // Create SDP offer
    const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: false })
    await pc.setLocalDescription(offer)

    // Exchange SDP with OpenAI Realtime
    const url = `${apiBase}/v1/realtime?model=${encodeURIComponent(model)}`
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
    await pc.setRemoteDescription({ type: "answer", sdp: answerSdp })
  }

  toggleMute() {
    this.muted = !this.muted
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach((t) => (t.enabled = !this.muted))
    }
    return this.muted
  }

  stop() {
    if (this.pc) {
      this.pc.close()
      this.pc = null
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
  }
}


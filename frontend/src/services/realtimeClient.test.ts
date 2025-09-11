import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RealtimeVoiceClient } from './realtimeClient'

class MockTrack {
  enabled = true
  stop = vi.fn()
}

class MockStream {
  private tracks = [new MockTrack()]
  getAudioTracks() { return this.tracks as unknown as MediaStreamTrack[] }
  getTracks() { return this.tracks as unknown as MediaStreamTrack[] }
}

class MockPC {
  public ontrack: ((ev: any) => void) | null = null
  addTrack = vi.fn()
  createOffer = vi.fn(async () => ({ sdp: 'offer-sdp', type: 'offer' }))
  setLocalDescription = vi.fn(async () => {})
  setRemoteDescription = vi.fn(async () => {})
  close = vi.fn()
}

declare global {
  // eslint-disable-next-line no-var
  var RTCPeerConnection: any
  interface Navigator { mediaDevices: { getUserMedia: (c: any) => Promise<MediaStream> } }
}

describe('RealtimeVoiceClient', () => {
  beforeEach(() => {
    // @ts-ignore
    global.RTCPeerConnection = MockPC
    // @ts-ignore
    navigator.mediaDevices = { getUserMedia: vi.fn(async () => new MockStream() as unknown as MediaStream) }
    // Token fetch then SDP exchange
    vi.spyOn(global, 'fetch').mockImplementation(async (url: any, init: any) => {
      if (typeof url === 'string' && url.endsWith('/api/realtime/token')) {
        return new Response(JSON.stringify({ token: 'tok', model: 'm', api_base: 'https://api.openai.com' }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      if (typeof url === 'string' && url.includes('/v1/realtime?model=')) {
        return new Response('answer-sdp', { status: 200, headers: { 'Content-Type': 'application/sdp' } })
      }
      return new Response('not found', { status: 404 })
    })
  })

  it('starts, toggles mute, and stops', async () => {
    const c = new RealtimeVoiceClient('/api/realtime/token')
    const audio = document.createElement('audio')
    await c.start(audio)

    // Toggle mute twice
    const m1 = c.toggleMute()
    expect(m1).toBe(true)
    const m2 = c.toggleMute()
    expect(m2).toBe(false)

    // Stop without throwing
    c.stop()
  })
})


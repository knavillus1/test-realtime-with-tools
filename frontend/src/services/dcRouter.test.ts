import { describe, expect, it } from 'vitest'
import { routeDCEvent } from './dcRouter'

describe('dcRouter', () => {
  it('routes user transcript and assistant deltas', () => {
    const events: any[] = []
    routeDCEvent({ type: 'conversation.item.input_audio_transcription.completed', transcript: 'hello' }, { onUserTranscript: (u) => events.push(['u', u]) })
    routeDCEvent({ type: 'response.output_text.delta', delta: 'hi' }, { onAssistantTranscript: (a) => events.push(['a', a]) })
    expect(events).toEqual([
      ['u', { text: 'hello', final: true }],
      ['a', { text: 'hi', final: false }],
    ])
  })

  it('routes tool call and response completion with usage', () => {
    const seen: any = { tool: null, usage: null, done: null }
    routeDCEvent(
      { type: 'response.output_item.added', item: { type: 'tool_call', id: 'tc', name: 'capture_camera', arguments: '{"targetWidth":320}' } },
      { onToolCall: (t) => (seen.tool = t) }
    )
    routeDCEvent(
      { type: 'response.completed', response: { id: 'r1', usage: { input_tokens: 1, output_tokens: 2, total_tokens: 3 } } },
      { onUsage: (id, u) => (seen.usage = { id, u }), onResponseCompleted: (id) => (seen.done = id) }
    )
    expect(seen.tool).toEqual({ id: 'tc', name: 'capture_camera', args: '{"targetWidth":320}' })
    expect(seen.usage).toEqual({ id: 'r1', u: { input_tokens: 1, output_tokens: 2, total_tokens: 3 } })
    expect(seen.done).toBe('r1')
  })
})


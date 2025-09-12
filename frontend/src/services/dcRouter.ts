// Normalize representative DataChannel messages from the Realtime API and dispatch callbacks

import type { Usage } from './types'

export type Handlers = {
  onUserTranscript?: (u: { text: string; final: boolean }) => void
  onAssistantTranscript?: (a: { text: string; final: boolean }) => void
  onToolCall?: (t: { id?: string; name?: string; args?: string }) => void
  onUsage?: (responseId: string, usage: Usage) => void
  onResponseCompleted?: (responseId: string) => void
}

export function routeDCEvent(obj: any, h: Handlers): void {
  try {
    const t = obj?.type
    if (!t) return
    if (t === 'conversation.item.input_audio_transcription.completed') {
      const text = obj?.transcript || obj?.item?.content?.[0]?.transcript
      if (text && h.onUserTranscript) h.onUserTranscript({ text, final: true })
      return
    }
    if (t === 'response.output_text.delta') {
      const delta = obj?.delta
      if (delta && h.onAssistantTranscript) h.onAssistantTranscript({ text: String(delta), final: false })
      return
    }
    if (t === 'response.output_text.done') {
      const text = obj?.text
      if (text && h.onAssistantTranscript) h.onAssistantTranscript({ text: String(text), final: true })
      return
    }
    if (t === 'response.output_item.added' && obj?.item?.type === 'tool_call') {
      const call = obj.item
      if (h.onToolCall) h.onToolCall({ id: call?.id, name: call?.name, args: call?.arguments })
      return
    }
    if (t === 'response.completed') {
      const respId = obj?.response?.id || obj?.id
      const usage = obj?.response?.usage || obj?.usage
      if (respId && usage && h.onUsage) h.onUsage(String(respId), usage)
      if (respId && h.onResponseCompleted) h.onResponseCompleted(String(respId))
      return
    }
  } catch {
    // ignore
  }
}


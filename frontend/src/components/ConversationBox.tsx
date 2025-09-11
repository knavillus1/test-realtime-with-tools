import React, { useMemo } from 'react'

export type ConversationMessage = { role: 'user' | 'assistant'; text: string }
export type PartialMessage = { role: 'user' | 'assistant'; text: string }

export function ConversationBox({
  messages,
  partial,
  onClear,
}: {
  messages: ConversationMessage[]
  partial?: PartialMessage | null
  onClear?: () => void
}) {
  const value = useMemo(() => {
    const lines: string[] = []
    for (const m of messages) {
      lines.push(`${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
    }
    if (partial && partial.text) {
      lines.push(`${partial.role === 'user' ? 'User' : 'Assistant'}: ${partial.text}`)
    }
    return lines.join('\n')
  }, [messages, partial])

  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h3 style={{ margin: '4px 0' }}>Transcript (inline)</h3>
        <button onClick={onClear}>Clear</button>
      </div>
      <textarea
        readOnly
        value={value}
        style={{ width: '100%', height: 180, fontFamily: 'monospace', resize: 'vertical' }}
      />
    </div>
  )
}


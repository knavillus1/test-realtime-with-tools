import { describe, expect, it } from 'vitest'
import { accumulateUsage, type SessionTotals } from './usage'

describe('usage helpers', () => {
  it('accumulates usage fields with defaults', () => {
    const totals: SessionTotals = { input_tokens: 0, output_tokens: 0, total_tokens: 0, audio_in: 0, audio_out: 0, text_in: 0, text_out: 0, cached_in: 0 }
    accumulateUsage(totals, { input_tokens: 3, output_tokens: 7, input_token_details: { text_tokens: 3 }, output_token_details: { text_tokens: 7 } })
    expect(totals.input_tokens).toBe(3)
    expect(totals.output_tokens).toBe(7)
    expect(totals.total_tokens).toBe(0 + 3 + 7 - 0) // accumulated separately
    expect(totals.text_in).toBe(3)
    expect(totals.text_out).toBe(7)
  })
})


import type { Usage } from './types'

export type SessionTotals = {
  input_tokens: number
  output_tokens: number
  total_tokens: number
  audio_in: number
  audio_out: number
  text_in: number
  text_out: number
  cached_in: number
}

export function accumulateUsage(totals: SessionTotals, usage: Usage | null | undefined): SessionTotals {
  if (!usage) return totals
  totals.input_tokens += usage.input_tokens || 0
  totals.output_tokens += usage.output_tokens || 0
  const computedTotal = (usage.input_tokens || 0) + (usage.output_tokens || 0)
  totals.total_tokens += (usage.total_tokens == null ? computedTotal : usage.total_tokens)
  const id = usage.input_token_details || {}
  const od = usage.output_token_details || {}
  totals.text_in += id.text_tokens || 0
  totals.audio_in += id.audio_tokens || 0
  totals.cached_in += id.cached_tokens || 0
  totals.text_out += od.text_tokens || 0
  totals.audio_out += od.audio_tokens || 0
  return totals
}

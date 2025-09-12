// Shared types for realtime client helpers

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


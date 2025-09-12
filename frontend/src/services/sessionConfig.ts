export type SessionConfig = {
  baseInstructions: string
}

export function createDefaultConfig(): SessionConfig {
  return { baseInstructions: 'You are a realtime voice assistant.' }
}

export function mergeConfig(base: SessionConfig, overrides: Partial<SessionConfig> | null | undefined): SessionConfig {
  return { ...base, ...(overrides || {}) }
}


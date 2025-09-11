export type RealtimeLogger = {
  debug: (...args: any[]) => void
  info: (...args: any[]) => void
  warn: (...args: any[]) => void
  error: (...args: any[]) => void
  // Helpers
  redactToken: (token?: string | null) => string
  sdpSummary: (sdp?: string | null) => string
}

function prefix(level: string) {
  const ts = new Date().toISOString()
  return `[realtime] [${level}] ${ts}`
}

function hashShort(s: string): string {
  // lightweight non-crypto hash to avoid importing crypto
  let h = 5381
  for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i)
  // convert to unsigned and base36 trim
  return (h >>> 0).toString(36)
}

export function createRealtimeLogger(enabled: boolean): RealtimeLogger {
  const redactToken = (token?: string | null) => {
    if (!token) return '[redacted:token:none]'
    return `[redacted:token:${token.length}b]`
  }

  const sdpSummary = (sdp?: string | null) => {
    if (!sdp) return '[sdp:none]'
    const len = sdp.length
    const h = hashShort(sdp.slice(0, 2048))
    return `[sdp:len=${len},hash=${h}]`
  }

  if (!enabled) {
    const noop = () => {}
    return {
      debug: noop,
      info: noop,
      warn: noop,
      // Errors should always surface regardless of debug state
      error: (...args: any[]) => console.error(prefix('error'), ...args),
      redactToken,
      sdpSummary,
    }
  }

  return {
    debug: (...args: any[]) => console.debug(prefix('debug'), ...args),
    info: (...args: any[]) => console.info(prefix('info'), ...args),
    warn: (...args: any[]) => console.warn(prefix('warn'), ...args),
    error: (...args: any[]) => console.error(prefix('error'), ...args),
    redactToken,
    sdpSummary,
  }
}

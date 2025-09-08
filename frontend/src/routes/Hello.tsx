import { useEffect, useState } from 'react'

type HelloResponse = { message: string }

export default function Hello() {
  const [data, setData] = useState<HelloResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const res = await fetch('/api/hello')
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = (await res.json()) as HelloResponse
        if (!cancelled) setData(json)
      } catch (e: any) {
        if (!cancelled) setError(e?.message ?? String(e))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    run()
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) return <p>Loading…</p>
  if (error) return <p style={{ color: 'crimson' }}>Error: {error}</p>
  return <h2>{data?.message ?? '(no message)'}</h2>
}


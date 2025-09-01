import React from 'react'

export default function HelloApi() {
  const [message, setMessage] = React.useState<string>('')
  const [loading, setLoading] = React.useState<boolean>(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let cancelled = false
    async function fetchHello() {
      try {
        const res = await fetch('/api/hello')
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        if (!cancelled) setMessage(data.message ?? JSON.stringify(data))
      } catch (e: any) {
        if (!cancelled) setError(e?.message || 'Failed to fetch')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchHello()
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) return <p>Loading...</p>
  if (error) return <p style={{ color: '#ff6b6b' }}>Error: {error}</p>

  return (
    <div>
      <h2>Hello from API</h2>
      <p>{message}</p>
    </div>
  )
}


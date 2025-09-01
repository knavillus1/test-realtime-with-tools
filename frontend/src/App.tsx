import React, { useEffect, useState } from 'react'

type HelloResponse = { message: string }

export default function App() {
  const [data, setData] = useState<HelloResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('http://localhost:8000/api/hello')
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((json: HelloResponse) => setData(json))
      .catch((e: Error) => setError(e.message))
  }, [])

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', padding: 24 }}>
      <h1>Monorepo Hello World</h1>
      <p>Frontend: React + Vite</p>
      <p>Backend: Flask (port 8000)</p>
      <hr />
      {error && <p style={{ color: 'crimson' }}>Error: {error}</p>}
      {data ? (
        <p><strong>Message:</strong> {data.message}</p>
      ) : (
        <p>Loading message from backend…</p>
      )}
    </div>
  )
}


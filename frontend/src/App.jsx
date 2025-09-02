import React, { useEffect, useState } from 'react'

export default function App() {
  const [message, setMessage] = useState('Loading…')
  const [error, setError] = useState(null)

  useEffect(() => {
    fetch('/api/hello')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((data) => setMessage(data.message))
      .catch((err) => setError(err.message || String(err)))
  }, [])

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', padding: 24 }}>
      <h1>{error ? 'Error fetching' : message}</h1>
      {error && <p style={{ color: 'crimson' }}>{error}</p>}
    </div>
  )
}


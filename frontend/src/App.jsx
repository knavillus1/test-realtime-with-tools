import { useEffect, useState } from 'react'

export default function App() {
  const [status, setStatus] = useState('…')

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => setStatus(data?.status ?? 'error'))
      .catch(() => setStatus('error'))
  }, [])

  return (
    <>
      <h1>Hello, World!</h1>
      <p>Backend status: {status}</p>
    </>
  )
}

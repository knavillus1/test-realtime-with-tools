import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import App from './App'
import Hello from './routes/Hello'
import RealtimeVoice from './routes/RealtimeVoice'

const Root = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<App />} />
      <Route path="/hello" element={<Hello />} />
      <Route path="/realtime-voice" element={<RealtimeVoice />} />
    </Routes>
  </BrowserRouter>
)

const container = document.getElementById('root')
if (!container) throw new Error('Root container not found')
createRoot(container).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
)

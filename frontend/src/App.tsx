import React from 'react'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import HelloStatic from './pages/HelloStatic'
import HelloApi from './pages/HelloApi'

export default function App() {
  return (
    <BrowserRouter>
      <div style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>
        <h1>Test App</h1>
        <p>
          Backend proxy for <code>/api</code> points to <code>http://127.0.0.1:5000</code> in dev.
        </p>
        <nav style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
          <Link to="/hello-static">Hello Static</Link>
          <Link to="/hello-api">Hello API</Link>
        </nav>
        <Routes>
          <Route path="/hello-static" element={<HelloStatic />} />
          <Route path="/hello-api" element={<HelloApi />} />
          <Route path="*" element={<HelloStatic />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}

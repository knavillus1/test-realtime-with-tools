import { Link } from 'react-router-dom'

export default function App() {
  return (
    <div style={{ fontFamily: 'sans-serif', padding: 24 }}>
      <h1>Test App</h1>
      <p>Welcome. Visit the demo route:</p>
      <ul>
        <li>
          <Link to="/hello">Hello Demo</Link>
        </li>
        <li>
          <Link to="/realtime-voice">Realtime Voice</Link>
        </li>
      </ul>
    </div>
  )
}

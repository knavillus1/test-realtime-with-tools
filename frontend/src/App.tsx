import { useEffect, useState } from "react";

type HelloResponse = {
  message: string;
};

export default function App() {
  const [message, setMessage] = useState<string>("Loading...");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/hello")
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as HelloResponse;
        if (active) setMessage(data.message ?? "(no message)");
      })
      .catch((e) => {
        if (active) setError(String(e));
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", padding: 24 }}>
      <h1>Greenfield Scaffold</h1>
      <p>
        Backend says: <strong>{message}</strong>
      </p>
      {error && (
        <p style={{ color: "crimson" }}>
          Error fetching <code>/api/hello</code>: {error}
        </p>
      )}
      <p style={{ marginTop: 24, color: "#555" }}>
        This page fetches <code>/api/hello</code> from the Flask backend.
      </p>
    </div>
  );
}


import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import VoiceDemo from "./VoiceDemo";

const container = document.getElementById("root");
if (!container) {
  throw new Error("#root element not found");
}

createRoot(container).render(
  <StrictMode>
    <div style={{ fontFamily: "system-ui, sans-serif" }}>
      <App />
      <hr style={{ margin: "24px 0" }} />
      <VoiceDemo />
    </div>
  </StrictMode>
);

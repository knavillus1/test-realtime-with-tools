import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import VoicePage from "./pages/Voice";

// Redirect home to /voice to make the voice UI first-class
if (window.location.pathname === "/") {
  window.history.replaceState(null, "", "/voice");
}

const container = document.getElementById("root");
if (!container) {
  throw new Error("#root element not found");
}

createRoot(container).render(
  <StrictMode>
    <div style={{ fontFamily: "system-ui, sans-serif" }}>
      <VoicePage />
    </div>
  </StrictMode>
);

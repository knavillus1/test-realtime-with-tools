type DebugPanelProps = {
  visible: boolean;
};

export default function DebugPanel({ visible }: DebugPanelProps) {
  if (!visible) return null;
  return (
    <div
      aria-live="polite"
      style={{
        marginTop: 12,
        padding: 12,
        border: "1px solid var(--border-color, #ddd)",
        background: "var(--panel-bg, #fafafa)",
        borderRadius: 6,
        fontSize: 12,
      }}
    >
      <strong>Debug</strong>
      <div style={{ marginTop: 8, color: "#555" }}>
        This panel intentionally contains minimal information and no transcript data.
      </div>
    </div>
  );
}


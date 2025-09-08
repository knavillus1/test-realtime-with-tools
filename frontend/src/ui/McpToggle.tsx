import { useEffect, useState } from "react";
import { getPref, setPref } from "../state/ui_prefs";

type Props = {
  onChange?: (enabled: boolean, endpoint: string, token: string) => void;
};

export default function McpToggle({ onChange }: Props) {
  const [enabled, setEnabled] = useState<boolean>(() => (getPref("enableMcp") as boolean) ?? false);
  const [endpoint, setEndpoint] = useState<string>(() => (getPref("mcpEndpoint") as string) ?? "");
  const [token, setToken] = useState<string>(() => (getPref("mcpToken") as string) ?? "");

  useEffect(() => {
    setPref("enableMcp", enabled);
  }, [enabled]);
  useEffect(() => setPref("mcpEndpoint", endpoint), [endpoint]);
  useEffect(() => setPref("mcpToken", token), [token]);

  useEffect(() => {
    onChange?.(enabled, endpoint, token);
  }, [enabled, endpoint, token]);

  return (
    <div>
      <label style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled((e.target as HTMLInputElement).checked)} />
        Enable MCP tools
      </label>
      {enabled && (
        <div className="grid2" style={{ marginTop: 8 }}>
          <div>
            <label htmlFor="mcpEndpoint">MCP endpoint (stub)</label>
            <input id="mcpEndpoint" type="text" value={endpoint} onChange={(e) => setEndpoint((e.target as HTMLInputElement).value)} />
          </div>
          <div>
            <label htmlFor="mcpToken">MCP token (stub)</label>
            <input id="mcpToken" type="password" value={token} onChange={(e) => setToken((e.target as HTMLInputElement).value)} />
          </div>
        </div>
      )}
    </div>
  );
}


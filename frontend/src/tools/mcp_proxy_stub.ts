/**
 * MCP proxy stub tool. No network calls are performed.
 * Returns a stubbed message when enabled; if disabled, callers should register
 * a handler that returns { status: "disabled" }.
 */
export async function mcpProxyStub(args: any): Promise<{ status: string; message: string }> {
  const { name, params } = args || {};
  return {
    status: "stub",
    message: `MCP proxy is stubbed. Received name=${String(name || "<none>")}, params=${JSON.stringify(params || {})}`,
  };
}


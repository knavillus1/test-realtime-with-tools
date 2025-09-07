export * from "./webrtc";
export * from "./audio";
export * from "./session";

/**
 * Quick usage:
 *
 * import { createRealtimeClient } from "@test-app/realtime-client";
 *
 * const client = createRealtimeClient({
 *   tokenUrl: "/api/realtime/token",
 * });
 *
 * await client.start();
 * // ... audio plays via provided element or create your own sink and assign
 * await client.stop();
 */

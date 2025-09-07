export type TurnMode = "normal" | "semantic" | "disabled";

export type SessionUpdate = {
  type: "session.update";
  mode?: TurnMode;
  normal?: { threshold?: number; prefixMs?: number; silenceMs?: number };
  semantic?: { eagerness?: string };
  voice?: string;
  instructions?: string;
};

export function buildSessionUpdate(payload: Omit<SessionUpdate, "type">): SessionUpdate {
  return { type: "session.update", ...payload };
}

/**
 * Send a session.update message over a data channel on the given RTCPeerConnection.
 * Uses or creates a data channel named "oai-events".
 */
export function sendSessionUpdate(pc: RTCPeerConnection | null, update: SessionUpdate): boolean {
  if (!pc) return false;
  let ch = pc
    .getSenders()
    // @ts-ignore: hack to retrieve data channels is not standard; create a dedicated one instead
    && (pc as any)._oaiDataChannel;
  if (!ch) {
    try {
      ch = pc.createDataChannel("oai-events");
      (pc as any)._oaiDataChannel = ch;
    } catch {
      return false;
    }
  }
  try {
    const msg = JSON.stringify(update);
    ch.send(msg);
    return true;
  } catch {
    return false;
  }
}


/**
 * BattleSocket — the live WebSocket to the multiplayer worker.
 *
 * Reconnects with full-jitter backoff and resyncs from the next snapshot;
 * close codes the server uses to refuse entry end reconnection attempts.
 * Browsers hide refusal status codes, so joins are pre-checked over HTTP
 * (checkJoin) where it matters.
 */

export interface BattleSocketListener {
  onMessage: (msg: Record<string, unknown>) => void;
  onFatal: (err: "roomFull" | "matchStarted" | "roomNotFound" | "connectionLost" | "noPlayers") => void;
  onConnChanged: (state: "connecting" | "open" | "retrying") => void;
}

function jitterMs(attempt: number): number {
  const cap = 10_000;
  const base = Math.min(cap, 500 * 2 ** attempt);
  return Math.floor(base / 2 + Math.random() * (base / 2 + 1));
}

export class BattleSocket {
  private ws: WebSocket | null = null;
  private url: string | null = null;
  private attempts = 0;
  private stopped = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly listener: BattleSocketListener) {}

  connect(url: string): void {
    this.stopped = false;
    this.attempts = 0;
    this.url = url;
    this.open();
  }

  private open(): void {
    if (!this.url || typeof WebSocket === "undefined") return;
    this.listener.onConnChanged("connecting");
    const ws = new WebSocket(this.url);
    this.ws = ws;

    ws.onopen = () => {
      this.attempts = 0;
      this.listener.onConnChanged("open");
    };
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(String(e.data)) as Record<string, unknown>;
        this.listener.onMessage(msg);
      } catch {
        // malformed frame
      }
    };
    ws.onclose = (e) => {
      if (this.stopped) return;
      const code = e.code;
      const reason = e.reason ?? "";
      const fatal =
        code === 4001
          ? reason.includes("full")
            ? "roomFull"
            : "matchStarted"
          : code === 4004
            ? "roomNotFound"
            : code === 4010
              ? "noPlayers"
              : code >= 4000 && code < 5000
                ? "connectionLost"
                : null;
      if (fatal) {
        this.listener.onFatal(fatal);
      } else {
        this.scheduleRetry();
      }
    };
    ws.onerror = () => {
      // onclose follows; nothing to do here.
    };
  }

  private scheduleRetry(): void {
    if (this.stopped) return;
    this.listener.onConnChanged("retrying");
    const wait = jitterMs(this.attempts);
    this.attempts += 1;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => {
      if (!this.stopped) this.open();
    }, wait);
  }

  send(text: string): boolean {
    const ws = this.ws;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    try {
      ws.send(text);
      return true;
    } catch {
      return false;
    }
  }

  /** Leaves cleanly; no reconnect after this. */
  close(): void {
    this.stopped = true;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    const ws = this.ws;
    this.ws = null;
    try {
      ws?.close(1000, "bye");
    } catch {
      // already closed
    }
  }
}

export const BATTLE_BASE: string =
  (import.meta.env.VITE_BATTLE_BASE as string | undefined) ?? "wss://multiplayer-431926.rork.app";

/** Checks a room join over HTTP first: browsers cannot read WS refusal codes. */
export async function checkJoin(
  code: string,
  playerId: string,
): Promise<"ok" | "roomNotFound" | "roomFull" | "matchStarted" | "connectionLost"> {
  try {
    const resp = await fetch(`${BATTLE_BASE.replace("wss", "https")}/room/${code}/check?playerId=${encodeURIComponent(playerId)}`);
    if (resp.ok) return "ok";
    if (resp.status === 404) return "roomNotFound";
    if (resp.status === 409) {
      const reason = resp.headers.get("x-battle-reason") ?? "";
      return reason.includes("full") ? "roomFull" : "matchStarted";
    }
    return "connectionLost";
  } catch {
    return "connectionLost";
  }
}

export interface LbResponse {
  week: string;
  entries: {
    rank: number;
    playerId: string;
    name: string;
    difficulty: "easy" | "medium" | "hard" | "expert";
    finishMs: number;
    hints: number;
    score: number;
  }[];
}

/** This week's global top-100 by score. */
export async function fetchLeaderboard(): Promise<LbResponse> {
  const resp = await fetch(`${BATTLE_BASE.replace("wss", "https")}/leaderboard`);
  if (!resp.ok) throw new Error(`leaderboard HTTP ${resp.status}`);
  return (await resp.json()) as LbResponse;
}

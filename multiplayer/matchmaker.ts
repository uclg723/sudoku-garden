// Matchmaker — one singleton ("global") FIFO queue per mode+difficulty bucket.
// A bucket starts as soon as it has 4 players, or after 20 s once 2+ are waiting.

import { DurableObject } from "cloudflare:workers";
import { code4, type Difficulty, type Mode } from "./battle-room";

type Queued = { playerId: string; name: string; bucket: string; queuedAt: number };

const WAIT_MS = 20_000;

export class Matchmaker extends DurableObject {
  override async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("expected websocket", { status: 426 });
    }
    const url = new URL(request.url);
    const playerId = url.searchParams.get("playerId");
    const mode = url.searchParams.get("mode");
    const difficulty = url.searchParams.get("difficulty");
    if (!playerId || (mode !== "race" && mode !== "garden")) {
      return new Response("missing playerId or mode", { status: 400 });
    }
    if (!["easy", "medium", "hard", "expert"].includes(difficulty ?? "")) {
      return new Response("bad difficulty", { status: 400 });
    }
    const name = (url.searchParams.get("name") ?? "").trim().slice(0, 24) || "玩家";
    const bucket = `${mode}|${difficulty}`;

    // A reconnect re-queues; close the player's older queue socket.
    for (const old of this.ctx.getWebSockets(`player:${playerId}`)) {
      try {
        old.close(4000, "replaced");
      } catch {
        // already closed
      }
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server, ["waiting", `player:${playerId}`]);
    server.serializeAttachment({ playerId, name, bucket, queuedAt: Date.now() } satisfies Queued);

    // Return the 101 first; pairing happens in the background.
    this.ctx.waitUntil(this.broadcastBucket(bucket));
    const hasAlarm = await this.ctx.storage.getAlarm();
    if (hasAlarm === null) await this.ctx.storage.setAlarm(Date.now() + WAIT_MS);

    return new Response(null, { status: 101, webSocket: client });
  }

  override webSocketClose(ws: WebSocket, code: number, reason: string): void {
    if (code === 1006 || code === 1015) return;
    try {
      if (code === 1005) ws.close();
      else ws.close(code, reason);
    } catch {
      // already closed
    }
    // Someone left the queue: tell the rest how many are still waiting.
    const att = (() => {
      try {
        return ws.deserializeAttachment() as Queued | null;
      } catch {
        return null;
      }
    })();
    if (att) void this.broadcastBucket(att.bucket);
  }

  /** Tells every waiter in a bucket how many are queued now. */
  private broadcastBucket(bucket: string): Promise<void> {
    const inBucket = this.ctx
      .getWebSockets("waiting")
      .filter(
        (ws) =>
          ws.readyState === WebSocket.OPEN &&
          (ws.deserializeAttachment() as Queued | null)?.bucket === bucket,
      );
    for (const ws of inBucket) {
      try {
        ws.send(JSON.stringify({ t: "queued", count: inBucket.length }));
      } catch {
        // mid-close
      }
    }
    return Promise.resolve();
  }

  override async alarm(): Promise<void> {
    const buckets = new Map<string, { count: number; oldestWaited: number }>();
    const now = Date.now();
    for (const ws of this.ctx.getWebSockets("waiting")) {
      if (ws.readyState !== WebSocket.OPEN) continue;
      const att = ws.deserializeAttachment() as Queued | null;
      if (!att) continue;
      const cur = buckets.get(att.bucket);
      buckets.set(att.bucket, {
        count: (cur?.count ?? 0) + 1,
        oldestWaited: Math.max(cur?.oldestWaited ?? 0, now - att.queuedAt),
      });
    }
    let anyWaiting = false;
    for (const [bucket, info] of buckets) {
      if (info.count >= 4 || (info.count >= 2 && info.oldestWaited >= WAIT_MS)) {
        if (!(await this.tryMatch(bucket))) anyWaiting = true;
      } else if (info.count === 1 && info.oldestWaited >= WAIT_MS) {
        // Alone in the bucket for a full wait: release them instead of
        // leaving them on an endless spinner.
        for (const ws of this.ctx.getWebSockets("waiting")) {
          const att = ws.deserializeAttachment() as Queued | null;
          if (att?.bucket !== bucket) continue;
          try {
            ws.send(JSON.stringify({ t: "solo" }));
            ws.close(4010, "solo");
          } catch {
            // mid-close
          }
        }
      } else {
        anyWaiting = true;
      }
    }
    if (anyWaiting) await this.ctx.storage.setAlarm(Date.now() + WAIT_MS);
  }

  /** Returns true when at least one group was matched. */
  private async tryMatch(bucket: string): Promise<boolean> {
    const waiting = this.ctx
      .getWebSockets("waiting")
      .filter((ws) => ws.readyState === WebSocket.OPEN)
      .map((ws) => ({ ws, att: ws.deserializeAttachment() as Queued | null }))
      .filter((e) => e.att?.bucket === bucket)
      .sort((a, b) => (a.att?.queuedAt ?? 0) - (b.att?.queuedAt ?? 0));

    const now = Date.now();
    const oldestWaited = waiting.length ? now - (waiting[0]?.att?.queuedAt ?? now) : 0;
    const groupSize =
      waiting.length >= 4 || (waiting.length >= 2 && oldestWaited >= WAIT_MS) ? Math.min(4, waiting.length) : 0;
    if (!groupSize) return false;

    const group = waiting.slice(0, groupSize);
    const code = code4();
    const mode = group[0]?.att?.bucket.split("|")[0] as Mode;
    const difficulty = group[0]?.att?.bucket.split("|")[1] as Difficulty;
    const setup = JSON.stringify({
      mode,
      difficulty,
      players: group.map((e) => ({ id: e.att!.playerId, name: e.att!.name })),
    });

    for (const entry of group) {
      try {
        entry.ws.send(
          JSON.stringify({
            t: "matched",
            code,
            mode,
            difficulty,
            setup,
            host: entry === group[0],
          }),
        );
      } catch {
        // mid-close
      }
      try {
        entry.ws.close(1000, "matched");
      } catch {
        // already closed
      }
    }
    return true;
  }
}

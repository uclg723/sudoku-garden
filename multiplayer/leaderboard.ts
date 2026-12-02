// Weekly leaderboard: ONE global board. Score = (finishMs + 30s per hint)
// × difficulty weight; the lowest score ranks first. Top 100 shown.
// One DO ("global-v2") holds every week; entries are keyed by week start so a
// new week starts clean and old weeks are pruned once.
//
//   POST   /report?difficulty=medium   body { entries: [{ playerId, name, finishMs, hints }] }
//   GET    /leaderboard                -> { week, entries } (top 100 by score)
//   DELETE /leaderboard?playerId=x     admin row cleanup (x-admin-key header)

import { DurableObject } from "cloudflare:workers";

type LbEntry = {
  playerId: string;
  name: string;
  difficulty: string;
  finishMs: number;
  hints: number;
  score: number;
  at: number;
};

const HINT_PENALTY_MS = 30_000;
const WEIGHT: Record<string, number> = { easy: 1, medium: 1.5, hard: 2, expert: 2.5 };

export function scoreFor(difficulty: string, finishMs: number, hints: number): number {
  return Math.round((finishMs + HINT_PENALTY_MS * hints) * (WEIGHT[difficulty] ?? 1.5));
}

/** Days since the Monday 00:00 UTC that starts this week. */
function weekKey(now = Date.now()): string {
  const d = new Date(now);
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  const monday = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day);
  return String(Math.floor(monday / 86_400_000));
}

type LbEnv = { LB_ADMIN_KEY?: string };

/** SHA-256 of a string, hex — comparing digests avoids a string timing leak. */
async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export class Leaderboard extends DurableObject<LbEnv> {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // Admin cleanup: delete one player's rows. Gated on the shared secret.
    if (request.method === "DELETE") {
      const secret = this.env.LB_ADMIN_KEY ?? "";
      const given = request.headers.get("x-admin-key") ?? "";
      const ok = secret.length > 0 && (await sha256Hex(given)) === (await sha256Hex(secret));
      const playerId = url.searchParams.get("playerId") ?? "";
      if (!ok || !playerId) return new Response("forbidden", { status: 403 });
      const keys: string[] = [];
      const all = await this.ctx.storage.list();
      for (const k of all.keys()) {
        if (k.endsWith(`:${playerId}`)) keys.push(k);
      }
      await this.ctx.storage.delete(keys);
      return new Response("ok");
    }

    if (request.method === "POST") {
      const difficulty = url.searchParams.get("difficulty") ?? "medium";
      const body = (await request.json()) as {
        entries?: { playerId?: unknown; name?: unknown; finishMs?: unknown; hints?: unknown }[];
      };
      const week = weekKey();
      for (const e of body.entries ?? []) {
        if (typeof e.playerId !== "string" || typeof e.finishMs !== "number" || !(e.finishMs >= 0)) continue;
        const hints = typeof e.hints === "number" && e.hints >= 0 ? Math.floor(e.hints) : 0;
        const entry: LbEntry = {
          playerId: e.playerId,
          name: typeof e.name === "string" ? e.name.slice(0, 24) : "P",
          difficulty,
          finishMs: e.finishMs,
          hints,
          score: scoreFor(difficulty, e.finishMs, hints),
          at: Date.now(),
        };
        const key = `${week}:${e.playerId}`;
        const cur = await this.ctx.storage.get<LbEntry>(key);
        if (!cur || entry.score < cur.score) await this.ctx.storage.put(key, entry);
      }
      await this.prunePastWeeks(week);
      return new Response("ok");
    }

    const week = weekKey();
    const list = await this.ctx.storage.list<LbEntry>({ prefix: `${week}:` });
    const entries = [...list.values()]
      .filter((e) => typeof e.score === "number") // pre-scoring rows from an older version
      .sort((a, b) => a.score - b.score)
      .slice(0, 100)
      .map((e, i) => ({ rank: i + 1, ...e }));
    return Response.json({ week, entries });
  }

  /** Drop earlier weeks' entries, once per week. */
  private async prunePastWeeks(currentWeek: string): Promise<void> {
    const marker = `pruned:${currentWeek}`;
    if (await this.ctx.storage.get(marker)) return;
    const prefix = `${currentWeek}:`;
    const keys: string[] = [];
    const all = await this.ctx.storage.list({ prefix: "" });
    for (const k of all.keys()) {
      if (!k.startsWith(prefix)) keys.push(k);
    }
    for (let i = 0; i < keys.length; i += 128) {
      await this.ctx.storage.delete(keys.slice(i, i + 128));
    }
    await this.ctx.storage.put(marker, Date.now());
  }
}

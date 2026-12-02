// Sudoku Garden multiplayer: matchmaking + battle rooms.
//
// Routes:
//   GET  /ping                      health check
//   POST /room/create               -> { code } for a private room
//   GET  /room/<code>/check         join pre-check (browser WS can't read refusal codes)
//   WS   /matchmake                 random matchmaking (?mode=&difficulty=&playerId=&name=)
//   WS   /room/<code>               battle room (?playerId=&name=, host adds &setup=<json>)

import { BattleRoom, type Difficulty, type Mode } from "./battle-room";
import { Matchmaker } from "./matchmaker";
import { Leaderboard } from "./leaderboard";

export { BattleRoom, Matchmaker, Leaderboard };

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
};

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: CORS_HEADERS });
}

/** Proxied DO responses need CORS too, or browser fetches from the web app fail. */
async function withCors(resp: Response): Promise<Response> {
  const headers = new Headers(resp.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) headers.set(k, v);
  return new Response(resp.body, { status: resp.status, headers });
}

type Env = {
  MATCHMAKER: DurableObjectNamespace<Matchmaker>;
  ROOM: DurableObjectNamespace<BattleRoom>;
  LEADERBOARD: DurableObjectNamespace<Leaderboard>;
  LB_ADMIN_KEY?: string;
};

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const url = new URL(request.url);

    if (url.pathname === "/ping") return json({ ok: true, now: new Date().toISOString() });

    if (url.pathname === "/room/create" && request.method === "POST") {
      const mode = url.searchParams.get("mode");
      const difficulty = url.searchParams.get("difficulty");
      if ((mode !== "race" && mode !== "garden") || !["easy", "medium", "hard", "expert"].includes(difficulty ?? "")) {
        return json({ error: "bad_request" }, 400);
      }
      void mode;
      void difficulty;
      let code = "";
      for (let i = 0; i < 4; i += 1) code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
      return json({ code });
    }

    if (url.pathname === "/matchmake" && request.headers.get("Upgrade") === "websocket") {
      return env.MATCHMAKER.getByName("global").fetch(new Request(url.toString(), request));
    }

    if (url.pathname === "/leaderboard") {
      return withCors(await env.LEADERBOARD.getByName("global-v2").fetch(new Request(url.toString(), request)));
    }

    if (url.pathname === "/leaderboard/remove" && request.method === "POST") {
      return env.LEADERBOARD.getByName("global-v2").fetch(
        new Request(url.toString(), { method: "DELETE", headers: request.headers }),
      );
    }

    const roomMatch = url.pathname.match(/^\/room\/([^/]+)$/);
    if (roomMatch && request.headers.get("Upgrade") === "websocket") {
      return env.ROOM.getByName(roomMatch[1]!.toUpperCase()).fetch(new Request(url.toString(), request));
    }

    const checkMatch = url.pathname.match(/^\/room\/([^/]+)\/check$/);
    if (checkMatch && request.method === "GET") {
      return withCors(
        await env.ROOM.getByName(checkMatch[1]!.toUpperCase()).fetch(new Request(url.toString(), request)),
      );
    }

    return json({ error: "not_found" }, 404);
  },
} satisfies ExportedHandler<Env>;

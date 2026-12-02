// BattleRoom — one Durable Object per match (2-4 players).
// Owns the lobby, the number draft, the shared/race board and the results.
// The solution never leaves this object: clients only ever learn whether a
// fill was right, so the game cannot be cheated from the client.

import { DurableObject } from "cloudflare:workers";
import { generateSolution, makeBalancedPuzzle } from "./sudoku";

export type Mode = "race" | "garden";
export type Difficulty = "easy" | "medium" | "hard" | "expert";

const BLANKS_PER_DIGIT: Record<Difficulty, number> = { easy: 4, medium: 5, hard: 6, expert: 7 };
const PICK_MS = 8_000;
const MATCH_MS = 30 * 60_000;
const DC_GRACE_MS = 60_000;
const MAX_PLAYERS = 4;

type Player = {
  id: string;
  name: string;
  host: boolean;
  digits: number[];
  progress: number;
  total: number;
  mistakes: number;
  hints: number;
  finishMs: number | null;
  dnf: boolean;
  connected: boolean;
  disconnectedAt: number | null;
};

type Setup = { mode: Mode; difficulty: Difficulty; players: { id: string; name: string }[] };

type Phase = "lobby" | "draft" | "playing" | "finished";

type State = {
  mode: Mode;
  difficulty: Difficulty;
  phase: Phase;
  players: Player[];
  draft: { order: string[]; idx: number; taken: { digit: number; by: string }[]; deadline: number } | null;
  // digit-1 -> player id, or null when the digit stays pre-filled (2/4 player games).
  digits: (string | null)[];
  puzzle: number[] | null;
  solution: number[] | null;
  // Shared board, cell -> { d, by }: garden always; race since v2, where the
  // first correct fill claims the cell.
  entries: Record<number, { d: number; by: string }>;
  raceEntries: Record<string, number[]> | null;
  startedAt: number | null;
};

type Attachment = { playerId: string };

function code4(): string {
  const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  let out = "";
  for (let i = 0; i < 4; i += 1) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

function cleanName(raw: string | null): string {
  const name = (raw ?? "").trim().slice(0, 24);
  return name.length ? name : "玩家";
}

export class BattleRoom extends DurableObject {
  /** Match over: publish the phase and report the winner to the weekly leaderboard. */
  private async finishMatch(state: State): Promise<void> {
    // Race: the board belongs to everyone — when it fills up, every active
    // player finishes together and ranking falls back to claimed cells.
    if (state.mode === "race" && state.puzzle) {
      const full = state.puzzle.every((v, i) => v !== 0 || state.entries[i] !== undefined);
      if (full) {
        const t = Date.now() - (state.startedAt ?? Date.now());
        for (const p of state.players) if (p.finishMs === null && !p.dnf) p.finishMs = t;
      }
    }
    state.phase = "finished";
    await this.writeState(state);
    this.broadcastSnapshots(state);
    try {
      const env = this.env as { LEADERBOARD?: DurableObjectNamespace };
      // Only the winner goes on the weekly board: on a shared race board a
      // loser's time is the whole board's completion time, not their own.
      const top = this.results(state)[0];
      const topPlayer = state.players.find((p) => p.id === top?.id);
      const entries = top && topPlayer && top.finishMs !== null
        ? [{ playerId: top.id, name: topPlayer.name, finishMs: top.finishMs, hints: topPlayer.hints }]
        : [];
      if (env.LEADERBOARD && entries.length) {
        await env.LEADERBOARD.getByName("global-v2").fetch(
          `https://leaderboard/report?difficulty=${state.difficulty}`,
          { method: "POST", body: JSON.stringify({ entries }), headers: { "content-type": "application/json" } },
        );
      }
    } catch {
      // The leaderboard is best effort: a failed report never breaks the match.
    }
  }

  /** Match over: first finisher wins and ends it for everyone; race waits for a full board. */
  private matchOver(state: State): boolean {
    if (state.mode === "race") {
      // Shared board: the match runs until every blank is claimed.
      return state.puzzle != null && state.puzzle.every((v, i) => v !== 0 || state.entries[i] !== undefined);
    }
    return (
      state.players.some((p) => p.finishMs !== null) ||
      state.players.every((p) => p.finishMs !== null || p.dnf)
    );
  }

  /** How many cells this player has claimed on the shared board. */
  private claimsOf(state: State, playerId: string): number {
    return Object.values(state.entries).filter((e) => e.by === playerId).length;
  }

  private async readState(): Promise<State | null> {
    return (await this.ctx.storage.get<State>("state")) ?? null;
  }

  private async writeState(state: State): Promise<void> {
    await this.ctx.storage.put("state", state);
  }

  override async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const playerId = url.searchParams.get("playerId");

    // HTTP pre-check for browsers: the WebSocket API hides refusal status
    // codes, so web clients ask here first. Same rules as the WS join below.
    if (url.pathname.endsWith("/check")) {
      if (!playerId) return new Response("missing playerId", { status: 400 });
      const state = await this.readState();
      if (!state) return this.httpRefuse("room not found", 404);
      if (state.players.some((p) => p.id === playerId)) return new Response(null, { status: 200 });
      if (state.phase !== "lobby") return this.httpRefuse("match already started", 409);
      if (state.players.length >= MAX_PLAYERS) return this.httpRefuse("room full", 409);
      return new Response(null, { status: 200 });
    }

    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("expected websocket", { status: 426 });
    }
    if (!playerId) return new Response("missing playerId", { status: 400 });
    const name = cleanName(url.searchParams.get("name"));

    let state = await this.readState();

    if (!state) {
      // First connection populates the room (first write wins).
      const setupRaw = url.searchParams.get("setup");
      if (!setupRaw) {
        return this.refuse("room not found", 4004);
      }
      let setup: Setup;
      try {
        setup = JSON.parse(setupRaw) as Setup;
      } catch {
        return this.refuse("bad setup", 4004);
      }
      if (setup.mode !== "race" && setup.mode !== "garden") return this.refuse("bad setup", 4004);
      if (!["easy", "medium", "hard", "expert"].includes(setup.difficulty)) return this.refuse("bad setup", 4004);
      const hosts = (Array.isArray(setup.players) ? setup.players : []).filter((p) => typeof p?.id === "string");
      if (!hosts.length || hosts.length > MAX_PLAYERS) return this.refuse("bad setup", 4004);
      state = {
        mode: setup.mode,
        difficulty: setup.difficulty,
        phase: "lobby",
        players: hosts.slice(0, MAX_PLAYERS).map((p, i) => this.newPlayer(p.id, cleanName(p.name ?? null) || name, i === 0)),
        draft: null,
        digits: Array(9).fill(null),
        puzzle: null,
        solution: null,
        entries: {},
        raceEntries: null,
        startedAt: null,
      };
      // The connector must be one of the setup players (the host).
      if (!state.players.some((p) => p.id === playerId)) state.players[0]!.id = playerId;
      await this.writeState(state);
    }

    const existing = state.players.find((p) => p.id === playerId);
    if (!existing) {
      if (state.phase !== "lobby") return this.refuse("match already started", 4001);
      if (state.players.length >= MAX_PLAYERS) return this.refuse("room full", 4001);
      state.players.push(this.newPlayer(playerId, name, false));
    }

    const me = state.players.find((p) => p.id === playerId)!;
    me.name = name;
    me.connected = true;
    me.disconnectedAt = null;
    await this.writeState(state);

    // A reconnect of the same player replaces its old socket.
    for (const old of this.ctx.getWebSockets(`player:${playerId}`)) safeClose(old, 4000, "replaced");

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server, [`player:${playerId}`]);
    server.serializeAttachment({ playerId } satisfies Attachment);

    this.sendTo(playerId, JSON.stringify({ t: "snapshot", ...this.snapshotFor(state, playerId) }));
    this.broadcastSnapshots(state);
    this.schedule(state);
    return new Response(null, { status: 101, webSocket: client });
  }

  private httpRefuse(reason: string, status: number): Response {
    return new Response(JSON.stringify({ error: reason }), {
      status,
      headers: { "content-type": "application/json", "x-battle-reason": reason },
    });
  }

  private refuse(reason: string, code: number): Response {
    // Answer before the upgrade: an accept-then-close pair never reaches the
    // client on Cloudflare, leaving the socket open and silent. The Android
    // client maps these statuses back to its fatal errors.
    const status = code === 4004 ? 404 : 409;
    return new Response(JSON.stringify({ error: reason, wsCode: code }), {
      status,
      headers: { "x-battle-code": String(code), "x-battle-reason": reason, "content-type": "application/json" },
    });
  }

  private newPlayer(id: string, name: string, host: boolean): Player {
    return {
      id, name, host, digits: [], progress: 0, total: 0,
      mistakes: 0, hints: 0, finishMs: null, dnf: false,
      connected: true, disconnectedAt: null,
    };
  }

  override async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (typeof raw !== "string") return;
    const att = ws.deserializeAttachment() as Attachment | null;
    if (!att) return;
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return;
    }
    const state = await this.readState();
    if (!state) return;
    const me = state.players.find((p) => p.id === att.playerId);
    if (!me) return;

    switch (msg.t) {
      case "start":
        await this.handleStart(state, me);
        break;
      case "pick":
        await this.handlePick(state, me, Number(msg.digit));
        break;
      case "fill":
        await this.handleFill(state, me, Number(msg.cell), Number(msg.digit));
        break;
      case "hint":
        await this.handleHint(state, me);
        break;
      case "leave":
        await this.handleLeave(state, me);
        break;
      default:
        break;
    }
  }

  override webSocketClose(ws: WebSocket, code: number, reason: string): void {
    if (code === 1006 || code === 1015) return;
    try {
      if (code === 1005) ws.close();
      else ws.close(code, reason);
    } catch {
      // already closed
    }
    void this.markDisconnected(ws);
  }

  private async markDisconnected(ws: WebSocket): Promise<void> {
    const att = (() => {
      try {
        return ws.deserializeAttachment() as Attachment | null;
      } catch {
        return null;
      }
    })();
    if (!att) return;
    const state = await this.readState();
    if (!state) return;
    const me = state.players.find((p) => p.id === att.playerId);
    if (!me || !me.connected) return;
    me.connected = false;
    me.disconnectedAt = Date.now();
    await this.writeState(state);
    this.broadcastSnapshots(state);
    this.schedule(state);
    // An emptied finished room cleans itself up.
    if (state.phase === "finished" && this.ctx.getWebSockets().length === 0) {
      await this.ctx.storage.deleteAll();
    }
  }

  override async webSocketError(_ws: WebSocket): Promise<void> {
    // The socket is dead; the close handler does the bookkeeping.
  }

  // ---------- lobby / draft ----------

  private async handleStart(state: State, me: Player): Promise<void> {
    if (state.phase !== "lobby" || !me.host || state.players.length < 2) return;
    if (state.mode === "race") {
      await this.startMatch(state);
      return;
    }
    const perPlayer = Math.floor(9 / state.players.length); // 2→4, 3→3, 4→2
    const order: string[] = [];
    for (let round = 0; round < perPlayer; round += 1) {
      const roundOrder = state.players.map((p) => p.id);
      if (round % 2 === 1) roundOrder.reverse();
      order.push(...roundOrder);
    }
    state.phase = "draft";
    state.draft = { order, idx: 0, taken: [], deadline: Date.now() + PICK_MS };
    await this.writeState(state);
    this.broadcastSnapshots(state);
    this.schedule(state);
  }

  private async handlePick(state: State, me: Player, digit: number): Promise<void> {
    if (state.phase !== "draft" || !state.draft) return;
    if (state.draft.order[state.draft.idx] !== me.id) return;
    if (!Number.isInteger(digit) || digit < 1 || digit > 9) return;
    if (state.digits[digit - 1] !== null) return;

    state.digits[digit - 1] = me.id;
    me.digits.push(digit);
    state.draft.taken.push({ digit, by: me.id });
    state.draft.idx += 1;

    if (state.draft.idx >= state.draft.order.length) {
      state.draft = null;
      await this.startMatch(state);
      return;
    }
    state.draft.deadline = Date.now() + PICK_MS;
    await this.writeState(state);
    this.broadcastSnapshots(state);
    this.schedule(state);
  }

  private async autoPick(state: State): Promise<void> {
    if (state.phase !== "draft" || !state.draft) return;
    const currentId = state.draft.order[state.draft.idx];
    const current = state.players.find((p) => p.id === currentId);
    if (!current) return;
    const free: number[] = [];
    for (let d = 1; d <= 9; d += 1) if (state.digits[d - 1] === null) free.push(d);
    if (!free.length) return;
    const digit = free[Math.floor(Math.random() * free.length)]!;
    state.digits[digit - 1] = current.id;
    current.digits.push(digit);
    state.draft.taken.push({ digit, by: current.id });
    state.draft.idx += 1;
    if (state.draft.idx >= state.draft.order.length) {
      state.draft = null;
      await this.startMatch(state);
      return;
    }
    state.draft.deadline = Date.now() + PICK_MS;
  }

  // ---------- match ----------

  private async startMatch(state: State): Promise<void> {
    const k = BLANKS_PER_DIGIT[state.difficulty];
    const claimed = state.mode === "garden"
      ? state.digits.map((owner, i) => (owner !== null ? i + 1 : null)).filter((d): d is number => d !== null)
      : [];

    let puzzle: number[] | null = null;
    const solution = generateSolution();
    for (let attempt = 0; attempt < 60 && puzzle === null; attempt += 1) {
      puzzle = makeBalancedPuzzle(solution, k, claimed);
    }
    if (puzzle === null) {
      // Extremely unlikely; relax by one blank per digit rather than fail the room.
      puzzle = makeBalancedPuzzle(solution, Math.max(1, k - 1), claimed);
    }

    state.puzzle = puzzle;
    state.solution = solution;
    state.entries = {};
    state.raceEntries = null;
    state.startedAt = Date.now();
    state.phase = "playing";

    const blanksOf = (digit: number): number =>
      puzzle!.reduce((n, v, i) => (v === 0 && solution[i] === digit ? n + 1 : n), 0);

    for (const p of state.players) {
      p.progress = 0;
      p.mistakes = 0;
      p.hints = 0;
      p.finishMs = null;
      p.dnf = false;
      if (state.mode === "race") {
        // Shared board: progress is claimed cells; the board completes at total.
        p.digits = [];
        p.total = puzzle!.reduce((n, v) => (v === 0 ? n + 1 : n), 0);
      } else {
        p.total = p.digits.reduce((n, d) => n + blanksOf(d), 0);
      }
    }
    await this.writeState(state);
    this.broadcastSnapshots(state);
    this.schedule(state);
  }

  private async handleFill(state: State, me: Player, cell: number, digit: number): Promise<void> {
    if (state.phase !== "playing" || state.solution === null || me.dnf || me.finishMs !== null) return;
    if (!Number.isInteger(cell) || cell < 0 || cell > 80) return;
    if (!Number.isInteger(digit) || digit < 1 || digit > 9) return;
    const now = Date.now();

    if (state.mode === "race") {
      // Shared board: first correct fill claims the cell for good.
      if (state.entries[cell]) return;
      if (state.solution[cell] !== digit) {
        me.mistakes += 1;
        await this.writeState(state);
        this.sendTo(me.id, JSON.stringify({ t: "wrong", cell, digit, mistakes: me.mistakes }));
        this.broadcastSnapshots(state);
        return;
      }
      state.entries[cell] = { d: digit, by: me.id };
      me.progress = this.claimsOf(state, me.id);
    } else {
      const owner = state.digits[digit - 1];
      if (owner !== me.id) return;
      if (state.entries[cell]) return;
      if (state.solution[cell] !== digit) {
        me.mistakes += 1;
        await this.writeState(state);
        this.sendTo(me.id, JSON.stringify({ t: "wrong", cell, digit, mistakes: me.mistakes }));
        this.broadcastSnapshots(state);
        return;
      }
      state.entries[cell] = { d: digit, by: me.id };
      me.progress = me.digits.reduce(
        (n, d) => n + Object.values(state.entries).filter((e) => e.d === d).length,
        0,
      );
      if (me.progress >= me.total && me.total > 0) me.finishMs = now - (state.startedAt ?? now);
    }

    if (this.matchOver(state)) {
      await this.finishMatch(state);
      return;
    }
    await this.writeState(state);
    this.broadcastSnapshots(state);
  }

  private async handleHint(state: State, me: Player): Promise<void> {
    if (state.phase !== "playing" || state.solution === null || me.dnf || me.finishMs !== null) return;

    if (state.mode === "race") {
      const empty: number[] = [];
      for (let cell = 0; cell < 81; cell += 1) {
        if (state.puzzle![cell] === 0 && !state.entries[cell]) empty.push(cell);
      }
      if (!empty.length) return;
      const cell = empty[Math.floor(Math.random() * empty.length)]!;
      state.entries[cell] = { d: state.solution[cell]!, by: me.id };
      me.hints += 1;
      me.progress = this.claimsOf(state, me.id);
    } else {
      const mine: number[] = [];
      for (let cell = 0; cell < 81; cell += 1) {
        const d = state.solution[cell]!;
        if (!state.entries[cell] && state.digits[d - 1] === me.id) mine.push(cell);
      }
      if (!mine.length) return;
      const cell = mine[Math.floor(Math.random() * mine.length)]!;
      const d = state.solution[cell]!;
      state.entries[cell] = { d, by: me.id };
      me.hints += 1;
      me.progress = me.digits.reduce(
        (n, digit) => n + Object.values(state.entries).filter((e) => e.d === digit).length,
        0,
      );
      if (me.progress >= me.total && me.total > 0) me.finishMs = Date.now() - (state.startedAt ?? Date.now());
    }

    if (this.matchOver(state)) {
      await this.finishMatch(state);
      return;
    }
    await this.writeState(state);
    this.broadcastSnapshots(state);
  }

  private async handleLeave(state: State, me: Player): Promise<void> {
    if (state.phase === "lobby") {
      state.players = state.players.filter((p) => p.id !== me.id);
      if (!state.players.length) {
        await this.ctx.storage.deleteAll();
        return;
      }
      if (me.host) state.players[0]!.host = true;
      await this.writeState(state);
      this.broadcastSnapshots(state);
      return;
    }
    if (state.phase === "playing" || state.phase === "draft") {
      me.dnf = true;
      me.connected = false;
      await this.writeState(state);
      this.broadcastSnapshots(state);
      if (state.players.every((p) => p.finishMs !== null || p.dnf)) {
        await this.finishMatch(state);
      }
    }
    for (const s of this.ctx.getWebSockets(`player:${me.id}`)) safeClose(s, 1000, "left");
  }

  // ---------- snapshots ----------

  private results(state: State) {
    return state.players
      .slice()
      .sort((a, b) => {
        if (a.finishMs !== null && b.finishMs !== null) return a.finishMs - b.finishMs;
        if (a.finishMs !== null) return -1;
        if (b.finishMs !== null) return 1;
        if (a.dnf !== b.dnf) return a.dnf ? 1 : -1;
        return b.progress - a.progress;
      })
      .map((p, i) => ({
        rank: i + 1, id: p.id, name: p.name, finishMs: p.finishMs, dnf: p.dnf,
        hints: p.hints, mistakes: p.mistakes, progress: p.progress, total: p.total,
      }));
  }

  private snapshotFor(state: State, playerId: string) {
    const me = state.players.find((p) => p.id === playerId);
    const publicPlayers = state.players.map((p) => ({
      id: p.id, name: p.name, host: p.host, digits: p.digits,
      progress: p.progress, total: p.total, mistakes: p.mistakes, hints: p.hints,
      finishMs: p.finishMs, connected: p.connected, dnf: p.dnf,
    }));
    const base: Record<string, unknown> = {
      code: this.ctx.id.name ?? "",
      mode: state.mode,
      difficulty: state.difficulty,
      phase: state.phase,
      you: playerId,
      hostId: state.players.find((p) => p.host)?.id ?? "",
      players: publicPlayers,
      serverNow: Date.now(),
      startedAt: state.startedAt,
    };
    if (state.phase === "draft" && state.draft) {
      base.draft = {
        order: state.draft.order,
        idx: state.draft.idx,
        taken: state.draft.taken,
        deadline: state.draft.deadline,
      };
    }
    if (state.phase === "playing" || state.phase === "finished") {
      base.puzzle = state.puzzle;
      // The shared board goes to everyone; per-player colouring happens client-side.
      base.entries = state.entries;
      if (state.mode === "race") {
        // Derived per-player boards, so older v1 clients keep rendering.
        const view = (id: string): number[] => {
          const arr: number[] = Array(81).fill(0);
          for (const [cell, e] of Object.entries(state.entries)) {
            if (e.by === id) arr[Number(cell)] = e.d;
          }
          return arr;
        };
        base.myEntries = view(playerId);
        const opp: Record<string, number[]> = {};
        for (const p of state.players) {
          if (p.id !== playerId) opp[p.id] = view(p.id);
        }
        base.oppEntries = opp;
        base.myDigits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
      } else {
        base.myDigits = me?.digits ?? [];
        base.myRemaining = state.puzzle && state.solution
          ? (me?.digits ?? []).map((d) => {
              const blanks: number[] = [];
              for (let cell = 0; cell < 81; cell += 1) {
                if (state.puzzle![cell] === 0 && state.solution![cell] === d) blanks.push(cell);
              }
              return { digit: d, left: blanks.filter((cell) => !state.entries[cell]).length };
            })
          : [];
      }
      base.results = state.phase === "finished" ? this.results(state) : null;
    }
    return base;
  }

  private sendTo(playerId: string, data: string): void {
    for (const ws of this.ctx.getWebSockets(`player:${playerId}`)) {
      try {
        ws.send(data);
      } catch {
        // mid-close
      }
    }
  }

  private broadcastSnapshots(state: State): void {
    for (const ws of this.ctx.getWebSockets()) {
      const att = (() => {
        try {
          return ws.deserializeAttachment() as Attachment | null;
        } catch {
          return null;
        }
      })();
      if (!att) continue;
      this.sendTo(att.playerId, JSON.stringify({ t: "snapshot", ...this.snapshotFor(state, att.playerId) }));
    }
  }

  // ---------- timers ----------

  /** Arms the earliest relevant deadline: draft turn, disconnect grace, match cap. */
  private schedule(state: State): void {
    const now = Date.now();
    const deadlines: number[] = [];
    if (state.phase === "draft" && state.draft) deadlines.push(state.draft.deadline);
    if (state.phase === "playing" && state.startedAt) deadlines.push(state.startedAt + MATCH_MS);
    if (state.phase === "playing") {
      for (const p of state.players) {
        if (!p.connected && !p.dnf && p.finishMs === null && p.disconnectedAt) {
          deadlines.push(p.disconnectedAt + DC_GRACE_MS);
        }
      }
    }
    const next = deadlines.filter((d) => d > now).sort((a, b) => a - b)[0];
    if (next) void this.ctx.storage.setAlarm(next);
  }

  override async alarm(): Promise<void> {
    const state = await this.readState();
    if (!state) return;
    const now = Date.now();
    let changed = false;

    if (state.phase === "draft" && state.draft && state.draft.deadline <= now) {
      // Auto-pick every turn whose 8 s window has passed.
      while (state.phase === "draft" && state.draft && state.draft.deadline <= now) {
        await this.autoPick(state);
        if (state.phase !== "draft") break;
      }
      changed = true;
    }

    if (state.phase === "playing") {
      for (const p of state.players) {
        if (!p.connected && !p.dnf && p.finishMs === null && p.disconnectedAt && p.disconnectedAt + DC_GRACE_MS <= now) {
          p.dnf = true; // gone for more than 60 s: counted as not finished
          changed = true;
        }
      }
      if (state.startedAt && now >= state.startedAt + MATCH_MS) {
        for (const p of state.players) if (p.finishMs === null) p.dnf = true;
        await this.finishMatch(state);
      } else if (this.matchOver(state) || state.players.every((p) => p.dnf || p.finishMs !== null)) {
        await this.finishMatch(state);
      }
    }

    if (changed) await this.writeState(state);
    this.broadcastSnapshots(state);
    this.schedule(state);
  }
}

function safeClose(ws: WebSocket, code: number, reason: string): void {
  try {
    ws.close(code, reason);
  } catch {
    // already closed
  }
}

export { code4 };

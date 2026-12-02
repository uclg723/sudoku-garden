/**
 * useBattle — the multiplayer state machine for the web app.
 *
 * Screens: lobby → (matchmaking | room) → snapshot-driven draft/play/finish.
 * Identity (playerId + nickname) persists in localStorage; all game state
 * comes from server snapshots, never from local solving.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { BattleSocket, checkJoin, BATTLE_BASE } from "./client";
import type { BattleDifficulty, BattleError, BattleMode, BattleSnapshot } from "./types";

const LS_PLAYER_ID = "sudoku-garden.battle.playerId";
const LS_NICKNAME = "sudoku-garden.battle.nickname";

function makeId(): string {
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += b.toString(36).padStart(2, "0");
  return out;
}

function loadIdentity(): { playerId: string; initialName: string } {
  try {
    let id = localStorage.getItem(LS_PLAYER_ID);
    if (!id) {
      id = makeId();
      localStorage.setItem(LS_PLAYER_ID, id);
    }
    const name = localStorage.getItem(LS_NICKNAME) ?? "";
    return { playerId: id, initialName: name };
  } catch {
    return { playerId: makeId(), initialName: "" };
  }
}

export type BattleScreen = "lobby" | "matchmaking" | "room";
export type ConnState = "connecting" | "open" | "retrying";

export interface UseBattle {
  playerId: string;
  nickname: string;
  setNickname: (n: string) => void;
  screen: BattleScreen;
  snapshot: BattleSnapshot | null;
  conn: ConnState;
  fatal: BattleError | null;
  queueCount: number;
  matchmakingSeconds: number;
  elapsedMs: number;
  /** Latest wrong fill, for the shake feedback (seq grows per event). */
  lastWrong: { cell: number; digit: number; seq: number } | null;
  draftDeadlineIn: number;
  createRoom: (mode: BattleMode, difficulty: BattleDifficulty) => void;
  joinRoom: (code: string) => Promise<boolean>;
  quickMatch: (mode: BattleMode, difficulty: BattleDifficulty) => void;
  cancelMatchmaking: () => void;
  startMatch: () => void;
  pickDigit: (d: number) => void;
  fillCell: (cell: number, digit: number) => void;
  useHint: () => void;
  leave: () => void;
  backToLobby: () => void;
}

export function useBattle(): UseBattle {
  const identity = useMemo(() => loadIdentity(), []);
  const [nickname, setNicknameState] = useState(identity.initialName);
  const [screen, setScreen] = useState<BattleScreen>("lobby");
  const [snapshot, setSnapshot] = useState<BattleSnapshot | null>(null);
  const [conn, setConn] = useState<ConnState>("connecting");
  const [fatal, setFatal] = useState<BattleError | null>(null);
  const [queueCount, setQueueCount] = useState(1);
  const [matchmakingSeconds, setMatchmakingSeconds] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [lastWrong, setLastWrong] = useState<{ cell: number; digit: number; seq: number } | null>(null);

  const socketRef = useRef<BattleSocket | null>(null);
  const [clockDelta, setClockDelta] = useState(0);
  const wrongSeq = useRef(0);

  const setNickname = useCallback((n: string) => {
    const clean = n.trim().slice(0, 24);
    setNicknameState(clean);
    try {
      localStorage.setItem(LS_NICKNAME, clean);
    } catch {
      // storage unavailable
    }
  }, []);

  const closeSocket = useCallback(() => {
    socketRef.current?.close();
    socketRef.current = null;
  }, []);

  const leave = useCallback(() => {
    socketRef.current?.send(JSON.stringify({ t: "leave" }));
    closeSocket();
    setSnapshot(null);
    setScreen("lobby");
    setFatal(null);
    setConn("connecting");
  }, [closeSocket]);

  const backToLobby = useCallback(() => {
    closeSocket();
    setSnapshot(null);
    setScreen("lobby");
    setFatal(null);
    setConn("connecting");
  }, [closeSocket]);

  /** Opens a room socket; the host passes setup so the room initialises. */
  const openRoom = useCallback(
    (code: string, isHost: boolean, setup: { mode: BattleMode; difficulty: BattleDifficulty } | null) => {
      closeSocket();
      setFatal(null);
      setScreen("room");
      let params = `playerId=${encodeURIComponent(identity.playerId)}&name=${encodeURIComponent(nickname || "玩家")}`;
      if (isHost && setup) {
        params += `&setup=${encodeURIComponent(JSON.stringify({ mode: setup.mode, difficulty: setup.difficulty, players: [{ id: identity.playerId, name: nickname || "玩家" }] }))}`;
      }
      const socket = new BattleSocket({
        onMessage: (msg) => {
          const t = msg.t;
          if (t === "snapshot") {
            const snap = msg as unknown as BattleSnapshot;
            setClockDelta(snap.serverNow - Date.now());
            setSnapshot(snap);
            setConn("open");
          } else if (t === "wrong") {
            wrongSeq.current += 1;
            setLastWrong({ cell: Number(msg.cell), digit: Number(msg.digit), seq: wrongSeq.current });
          }
        },
        onFatal: (err) => {
          setFatal(err);
          closeSocket();
        },
        onConnChanged: setConn,
      });
      socketRef.current = socket;
      socket.connect(`${BATTLE_BASE}/room/${encodeURIComponent(code)}?${params}`);
    },
    [closeSocket, identity.playerId, nickname],
  );

  /** Matchmaker socket: waits for a matched room, then joins it as host or guest. */
  const openMatchmaker = useCallback(
    (mode: BattleMode, difficulty: BattleDifficulty) => {
      closeSocket();
      setFatal(null);
      setScreen("matchmaking");
      setQueueCount(1);
      setMatchmakingSeconds(0);
      const socket = new BattleSocket({
        onMessage: (msg) => {
          const t = msg.t;
          if (t === "matched") {
            const code = String(msg.code);
            const isHost = msg.host === true;
            const setup = isHost
              ? { mode: msg.mode as BattleMode, difficulty: msg.difficulty as BattleDifficulty }
              : null;
            openRoom(code, isHost, setup);
          } else if (t === "queued") {
            setQueueCount(Math.max(1, Number(msg.count) || 1));
          } else if (t === "solo") {
            setFatal("noPlayers");
            closeSocket();
          }
        },
        onFatal: (err) => {
          setFatal(err);
          closeSocket();
        },
        onConnChanged: setConn,
      });
      socketRef.current = socket;
      socket.connect(
        `${BATTLE_BASE}/matchmake?playerId=${encodeURIComponent(identity.playerId)}&name=${encodeURIComponent(nickname || "玩家")}&mode=${mode}&difficulty=${difficulty}`,
      );
    },
    [closeSocket, identity.playerId, nickname, openRoom],
  );

  /** Mints a code via /room/create, then opens the room as host. */
  const createRoom = useCallback(async (mode: BattleMode, difficulty: BattleDifficulty) => {
    try {
      const resp = await fetch(
        `${BATTLE_BASE.replace("wss", "https")}/room/create?mode=${mode}&difficulty=${difficulty}`,
        { method: "POST" },
      );
      if (!resp.ok) throw new Error(String(resp.status));
      const data = (await resp.json()) as { code: string };
      openRoom(data.code, true, { mode, difficulty });
    } catch {
      setFatal("connectionLost");
    }
  }, [openRoom]);

  const joinRoom = useCallback(
    async (code: string) => {
      const upper = code.trim().toUpperCase();
      if (upper.length !== 4) return false;
      const result = await checkJoin(upper, identity.playerId);
      if (result !== "ok") {
        setFatal(result as BattleError);
        return false;
      }
      openRoom(upper, false, null);
      return true;
    },
    [identity.playerId, openRoom],
  );

  const quickMatch = useCallback(
    (mode: BattleMode, difficulty: BattleDifficulty) => openMatchmaker(mode, difficulty),
    [openMatchmaker],
  );

  const cancelMatchmaking = useCallback(() => {
    closeSocket();
    setScreen("lobby");
    setConn("connecting");
  }, [closeSocket]);

  const startMatch = useCallback(() => {
    socketRef.current?.send(JSON.stringify({ t: "start" }));
  }, []);

  const pickDigit = useCallback((d: number) => {
    socketRef.current?.send(JSON.stringify({ t: "pick", digit: d }));
  }, []);

  const fillCell = useCallback((cell: number, digit: number) => {
    socketRef.current?.send(JSON.stringify({ t: "fill", cell, digit }));
  }, []);

  const useHint = useCallback(() => {
    socketRef.current?.send(JSON.stringify({ t: "hint" }));
  }, []);

  // Clock + elapsed tick.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);

  // Matchmaking seconds counter.
  useEffect(() => {
    if (screen !== "matchmaking") return;
    setMatchmakingSeconds(0);
    const timer = setInterval(() => setMatchmakingSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [screen]);

  // Clean up on unmount.
  useEffect(() => closeSocket, [closeSocket]);

  const elapsedMs = useMemo(() => {
    if (!snapshot?.startedAt) return 0;
    return Math.max(0, now + clockDelta - snapshot.startedAt);
  }, [now, snapshot, clockDelta]);

  const draftDeadlineIn = useMemo(() => {
    if (!snapshot?.draft?.deadline) return 0;
    return Math.max(0, snapshot.draft.deadline - (now + clockDelta));
  }, [now, snapshot, clockDelta]);

  return {
    playerId: identity.playerId,
    nickname,
    setNickname,
    screen,
    snapshot,
    conn,
    fatal,
    queueCount,
    matchmakingSeconds,
    elapsedMs,
    lastWrong,
    draftDeadlineIn,
    createRoom: (mode, difficulty) => {
      void createRoom(mode, difficulty);
    },
    joinRoom,
    quickMatch,
    cancelMatchmaking,
    startMatch,
    pickDigit,
    fillCell,
    useHint,
    leave,
    backToLobby,
  };
}

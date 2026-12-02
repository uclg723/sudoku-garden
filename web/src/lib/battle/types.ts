/**
 * Battle types — mirrors the multiplayer worker's room snapshot
 * (multiplayer/battle-room.ts snapshotFor). The solution never leaves the
 * server; clients only learn whether a fill was right.
 */

export type BattleMode = "race" | "garden";
export type BattleDifficulty = "easy" | "medium" | "hard" | "expert";
export type BattlePhase = "lobby" | "draft" | "playing" | "finished";

export interface BattlePlayer {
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
}

export interface BattleDraft {
  order: string[];
  idx: number;
  taken: { digit: number; by: string }[];
  deadline: number;
}

export interface BattleResultRow {
  rank: number;
  id: string;
  name: string;
  finishMs: number | null;
  dnf: boolean;
  hints: number;
  mistakes: number;
  progress: number;
  total: number;
}

export interface BattleSnapshot {
  code: string;
  mode: BattleMode;
  difficulty: BattleDifficulty;
  phase: BattlePhase;
  you: string;
  hostId: string;
  players: BattlePlayer[];
  serverNow: number;
  startedAt: number | null;
  draft?: BattleDraft | null;
  puzzle?: number[];
  myEntries?: number[];
  /** race: each opponent's filled cells, so their digits show on my board. */
  oppEntries?: Record<string, number[]>;
  entries?: Record<number, { d: number; by: string }>;
  myDigits?: number[];
  myRemaining?: { digit: number; left: number }[];
  results?: BattleResultRow[] | null;
}

/** Fatal join/connection errors surfaced to the UI. */
export type BattleError =
  | "roomFull"
  | "matchStarted"
  | "roomNotFound"
  | "connectionLost"
  | "noPlayers";

export interface BattleLbRow {
  rank: number;
  playerId: string;
  name: string;
  difficulty: BattleDifficulty;
  finishMs: number;
  hints: number;
  score: number;
}

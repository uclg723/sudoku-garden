/**
 * Statistics model and helpers.
 *
 * Statistics are stored locally on the device and never sent anywhere.
 */
import type { Difficulty } from "./sudoku/types";

/** Per-difficulty best/average time tracking (in ms). */
export interface DifficultyStat {
  played: number;
  completed: number;
  bestMs: number | null;
  totalCompleteMs: number;
  completeCountForAvg: number;
}

/** Top-level statistics record. */
export interface Stats {
  gamesStarted: number;
  gamesCompleted: number;
  byDifficulty: Record<Difficulty, DifficultyStat>;
  dailyCurrentStreak: number;
  dailyLongestStreak: number;
  lastDailyDate: string | null;
  totalHintsUsed: number;
}

export function emptyDifficultyStat(): DifficultyStat {
  return {
    played: 0,
    completed: 0,
    bestMs: null,
    totalCompleteMs: 0,
    completeCountForAvg: 0,
  };
}

export function emptyStats(): Stats {
  return {
    gamesStarted: 0,
    gamesCompleted: 0,
    byDifficulty: {
      easy: emptyDifficultyStat(),
      medium: emptyDifficultyStat(),
      hard: emptyDifficultyStat(),
      expert: emptyDifficultyStat(),
    },
    dailyCurrentStreak: 0,
    dailyLongestStreak: 0,
    lastDailyDate: null,
    totalHintsUsed: 0,
  };
}

export function completionRate(s: Stats): number {
  if (s.gamesStarted === 0) return 0;
  return s.gamesCompleted / s.gamesStarted;
}

export function averageMs(s: Stats, d: Difficulty): number | null {
  const ds = s.byDifficulty[d];
  if (ds.completeCountForAvg === 0) return null;
  return Math.round(ds.totalCompleteMs / ds.completeCountForAvg);
}

/** Reasonable upper bound for a single game: 24 hours. */
export const MAX_ELAPSED_MS = 24 * 60 * 60 * 1000;

/** Clamp elapsed time to a sane range so corrupted storage can't explode the UI. */
export function sanitizeElapsedMs(ms: number): number {
  if (!Number.isFinite(ms) || ms < 0) return 0;
  return Math.min(ms, MAX_ELAPSED_MS);
}

/** Format ms as M:SS or H:MM:SS. */
export function formatTime(ms: number): string {
  const totalSec = Math.floor(sanitizeElapsedMs(ms) / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Record a game start. Returns a new Stats object (immutable update).
 */
export function recordStart(s: Stats, d: Difficulty): Stats {
  const next: Stats = {
    ...s,
    byDifficulty: { ...s.byDifficulty },
    gamesStarted: s.gamesStarted + 1,
  };
  const ds = { ...s.byDifficulty[d], played: s.byDifficulty[d].played + 1 };
  next.byDifficulty[d] = ds;
  return next;
}

/**
 * Record a completed game. Updates completion counts, best/average time,
 * and daily streak (if it's a daily challenge for `today`).
 */
export function recordCompletion(
  s: Stats,
  d: Difficulty,
  elapsedMs: number,
  hintsUsed: number,
  isDaily: boolean,
  today: string,
): Stats {
  const next: Stats = {
    ...s,
    byDifficulty: { ...s.byDifficulty },
    gamesCompleted: s.gamesCompleted + 1,
    totalHintsUsed: s.totalHintsUsed + hintsUsed,
  };
  const prev = s.byDifficulty[d];
  const ds: DifficultyStat = {
    ...prev,
    completed: prev.completed + 1,
    bestMs: prev.bestMs == null ? elapsedMs : Math.min(prev.bestMs, elapsedMs),
    totalCompleteMs: prev.totalCompleteMs + elapsedMs,
    completeCountForAvg: prev.completeCountForAvg + 1,
  };
  next.byDifficulty[d] = ds;

  if (isDaily) {
    // Streak handling: increment if yesterday (or same-day completion already
    // counted — we guard against double counting same day).
    if (s.lastDailyDate === null) {
      next.dailyCurrentStreak = 1;
      next.lastDailyDate = today;
    } else if (s.lastDailyDate === today) {
      // Already counted today; don't increment again.
    } else {
      const prevDate = new Date(s.lastDailyDate);
      const dayMs = 86400000;
      const diff = Math.round((new Date(today).getTime() - prevDate.getTime()) / dayMs);
      if (diff === 1) {
        next.dailyCurrentStreak = s.dailyCurrentStreak + 1;
      } else if (diff <= 0) {
        // same or earlier (clock skew) — keep streak
        next.dailyCurrentStreak = s.dailyCurrentStreak;
      } else {
        next.dailyCurrentStreak = 1; // streak broken
      }
      next.lastDailyDate = today;
    }
    next.dailyLongestStreak = Math.max(s.dailyLongestStreak, next.dailyCurrentStreak);
  }

  return next;
}

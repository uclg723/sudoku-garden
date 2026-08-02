/**
 * Core Sudoku type definitions.
 *
 * A board is represented as a flat array of 81 cells (row-major order).
 * Value 0 denotes an empty cell; values 1–9 are the digits.
 */

/** A digit value: 1–9, or 0 for empty. */
export type Digit = number;

/** Flat 81-length board. 0 = empty. */
export type Board = Digit[];

/** Index 0–80 into the flat board. */
export type CellIndex = number;

/** Difficulty levels, ordered easiest → hardest. */
export type Difficulty = "easy" | "medium" | "hard" | "expert";

/** Per-cell notes (pencil marks). A set of digits 1–9. */
export type Notes = boolean[];

/** 9×9 grid of note arrays parallel to the board. */
export type NotesGrid = Notes[];

/**
 * A snapshot of an in-progress game, used for persistence and undo/redo.
 * Notes are stored as 9-bit boolean arrays per cell.
 */
export interface GameSnapshot {
  /** The original puzzle (givens), 0 for blanks. */
  puzzle: Board;
  /** The player's current entries, 0 for blanks. */
  entries: Board;
  /** Notes grid parallel to entries. */
  notes: NotesGrid;
  /** Difficulty the game was started at. */
  difficulty: Difficulty;
  /** Elapsed milliseconds accumulated before the last pause/resume. */
  elapsedMs: number;
  /** Epoch ms when the timer was last resumed; null when paused/stopped. */
  timerStartedAt: number | null;
  /** Number of mistakes made so far. */
  mistakes: number;
  /** Number of hints used. */
  hintsUsed: number;
  /** Whether the game was completed. */
  completed: boolean;
  /** Whether this is a daily challenge. */
  isDaily: boolean;
  /** Date string (YYYY-MM-DD) for daily challenges. */
  dailyDate: string | null;
  /** Seed used to generate the puzzle (for reproducibility/debug). */
  seed: number;
  /** Epoch ms when the game was created. */
  createdAt: number;
}

/** Default empty notes grid (no candidates anywhere). */
export function emptyNotesGrid(): NotesGrid {
  return Array.from({ length: 81 }, () => Array.from({ length: 9 }, () => false));
}

/** Default empty board. */
export function emptyBoard(): Board {
  return new Array(81).fill(0) as Board;
}

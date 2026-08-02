/**
 * Sudoku solver and solution-counter.
 *
 * Uses backtracking with row/column/box bitmasks for speed.
 * `countSolutions` stops early once `limit` solutions are found,
 * which is used to verify puzzle uniqueness (limit = 2).
 *
 * All functions are pure and side-effect free.
 */
import type { Board } from "./types";

/** Number of cells on a standard 9×9 board. */
const N = 81;
/** Size of a unit (row, column, or box). */
const UNIT = 9;

/** Bitmask helpers: bit d is set => digit (d+1) is used. */
const ALL_DIGITS_MASK = 0b111111111;

/** Row, column, and box bitmasks for a given board. Returns [rows, cols, boxes].
 *  Duplicates caused by conflicting givens are detected via `hasInitialConflict`. */
function computeMasks(board: Board): [number[], number[], number[]] {
  const rows = new Array(UNIT).fill(0);
  const cols = new Array(UNIT).fill(0);
  const boxes = new Array(UNIT).fill(0);
  for (let i = 0; i < N; i++) {
    const v = board[i];
 if (v === 0) continue;
    const bit = 1 << (v - 1);
    const r = (i / UNIT) | 0;
    const c = i % UNIT;
    const b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
    rows[r] |= bit;
    cols[c] |= bit;
    boxes[b] |= bit;
  }
  return [rows, cols, boxes];
}

/** True if the board has duplicate non-zero digits in any row/col/box.
 *  Such boards are unsolvable and must be rejected up-front, otherwise the
 *  backtracker explores a permanently-inconsistent search space. */
function hasInitialConflict(board: Board): boolean {
  const rows = new Array(UNIT).fill(0);
  const cols = new Array(UNIT).fill(0);
  const boxes = new Array(UNIT).fill(0);
  for (let i = 0; i < N; i++) {
    const v = board[i];
    if (v === 0) continue;
    const bit = 1 << (v - 1);
    const r = (i / UNIT) | 0;
    const c = i % UNIT;
    const b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
    if ((rows[r] | cols[c] | boxes[b]) & bit) return true;
    rows[r] |= bit;
    cols[c] |= bit;
    boxes[b] |= bit;
  }
  return false;
}

/** Box index for a cell index. */
export function boxIndexOf(i: number): number {
  const r = (i / UNIT) | 0;
  const c = i % UNIT;
  return ((r / 3) | 0) * 3 + ((c / 3) | 0);
}

/** Row index for a cell index. */
export function rowIndexOf(i: number): number {
  return (i / UNIT) | 0;
}

/** Column index for a cell index. */
export function colIndexOf(i: number): number {
  return i % UNIT;
}

/**
 * Find the empty cell with the fewest candidates (MRV heuristic).
 * Returns -1 if the board is full.
 */
function pickEmptyCell(board: Board, rows: number[], cols: number[], boxes: number[]): number {
  let best = -1;
  let bestCount = 10;
  for (let i = 0; i < N; i++) {
    if (board[i] !== 0) continue;
    const r = (i / UNIT) | 0;
    const c = i % UNIT;
    const b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
    const used = rows[r] | cols[c] | boxes[b];
    const candidates = ALL_DIGITS_MASK & ~used;
    const count = popcount(candidates);
    if (count < bestCount) {
      bestCount = count;
      best = i;
      if (count <= 1) return best; // forced move — no point searching further
    }
  }
  return best;
}

/** Population count (number of set bits). */
function popcount(x: number): number {
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}

/**
 * Solve the board in-place. Returns true if solved.
 * Mutates `board`. For a non-mutating version use `solve`.
 */
export function solveInPlace(board: Board): boolean {
  if (hasInitialConflict(board)) return false;
  const [rows, cols, boxes] = computeMasks(board);
  return backtrack(board, rows, cols, boxes);
}

function backtrack(board: Board, rows: number[], cols: number[], boxes: number[]): boolean {
  const i = pickEmptyCell(board, rows, cols, boxes);
  if (i === -1) return true; // complete

  const r = (i / UNIT) | 0;
  const c = i % UNIT;
  const b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
  const used = rows[r] | cols[c] | boxes[b];
  const candidates = ALL_DIGITS_MASK & ~used;

  for (let bit = 1, d = 1; d <= 9; bit <<= 1, d++) {
    if (candidates & bit) {
      board[i] = d;
      rows[r] |= bit;
      cols[c] |= bit;
      boxes[b] |= bit;
      if (backtrack(board, rows, cols, boxes)) return true;
      board[i] = 0;
      rows[r] &= ~bit;
      cols[c] &= ~bit;
      boxes[b] &= ~bit;
    }
  }
  return false;
}

/**
 * Non-mutating solve. Returns a solved copy or null if unsolvable.
 */
export function solve(board: Board): Board | null {
  const copy = board.slice();
  if (solveInPlace(copy)) return copy;
  return null;
}

/**
 * Count solutions up to `limit`. Returns the number found (capped at limit).
 * Does not mutate the input board.
 *
 * Use limit=2 to check uniqueness: result === 1 means exactly one solution.
 */
export function countSolutions(board: Board, limit: number = 2): number {
  if (hasInitialConflict(board)) return 0;
  const work = board.slice();
  const [rows, cols, boxes] = computeMasks(work);
  let count = 0;

  const rec = (): void => {
    if (count >= limit) return;
    const i = pickEmptyCell(work, rows, cols, boxes);
    if (i === -1) {
      count++;
      return;
    }
    const r = (i / UNIT) | 0;
    const c = i % UNIT;
    const b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
    const used = rows[r] | cols[c] | boxes[b];
    const candidates = ALL_DIGITS_MASK & ~used;

    for (let bit = 1, d = 1; d <= 9; bit <<= 1, d++) {
      if (count >= limit) return;
      if (candidates & bit) {
        work[i] = d;
        rows[r] |= bit;
        cols[c] |= bit;
        boxes[b] |= bit;
        rec();
        work[i] = 0;
        rows[r] &= ~bit;
        cols[c] &= ~bit;
        boxes[b] &= ~bit;
      }
    }
  };

  rec();
  return count;
}

/**
 * Returns true iff the board has exactly one solution.
 */
export function hasUniqueSolution(board: Board): boolean {
  return countSolutions(board, 2) === 1;
}

/**
 * Returns true iff the board is a completely filled, valid Sudoku solution.
 */
export function isSolved(board: Board): boolean {
  if (board.length !== N) return false;
  for (let i = 0; i < N; i++) {
    if (board[i] < 1 || board[i] > 9) return false;
  }
  const [rows, cols, boxes] = computeMasks(board);
  for (let u = 0; u < UNIT; u++) {
    if (rows[u] !== ALL_DIGITS_MASK) return false;
    if (cols[u] !== ALL_DIGITS_MASK) return false;
    if (boxes[u] !== ALL_DIGITS_MASK) return false;
  }
  return true;
}

/**
 * Sudoku validation: checks for conflicts in rows, columns, and boxes,
 * and validates the structural integrity of a board/puzzle.
 *
 * Pure functions, no side effects.
 */
import { boxIndexOf, colIndexOf, rowIndexOf } from "./solver";
import type { Board } from "./types";

const N = 81;
const UNIT = 9;

/** True if `board` has the right length and every cell is 0–9. */
export function isWellFormed(board: Board): boolean {
  if (board.length !== N) return false;
  for (let i = 0; i < N; i++) {
    const v = board[i];
    if (!Number.isInteger(v) || v < 0 || v > 9) return false;
  }
  return true;
}

/** Indices of cells that conflict with at least one other filled cell. */
export function findConflicts(board: Board): Set<number> {
  const conflicts = new Set<number>();

  for (let unit = 0; unit < UNIT; unit++) {
    const rowSeen = new Map<number, number[]>();
    const colSeen = new Map<number, number[]>();
    const boxSeen = new Map<number, number[]>();

    for (let k = 0; k < UNIT; k++) {
      const ri = unit * UNIT + k;
      const ci = k * UNIT + unit;
      const bi = ((unit / 3) | 0) * 27 + (unit % 3) * 3 + ((k / 3) | 0) * 9 + (k % 3);

      const rv = board[ri];
      if (rv !== 0) {
        const arr = rowSeen.get(rv) ?? [];
        arr.push(ri);
        rowSeen.set(rv, arr);
      }
      const cv = board[ci];
      if (cv !== 0) {
        const arr = colSeen.get(cv) ?? [];
        arr.push(ci);
        colSeen.set(cv, arr);
      }
      const bv = board[bi];
      if (bv !== 0) {
        const arr = boxSeen.get(bv) ?? [];
        arr.push(bi);
        boxSeen.set(bv, arr);
      }
    }

    for (const arr of rowSeen.values()) if (arr.length > 1) arr.forEach((i) => conflicts.add(i));
    for (const arr of colSeen.values()) if (arr.length > 1) arr.forEach((i) => conflicts.add(i));
    for (const arr of boxSeen.values()) if (arr.length > 1) arr.forEach((i) => conflicts.add(i));
  }

  return conflicts;
}

/** True if cell `i`'s current value conflicts with any peer. */
export function hasConflictAt(board: Board, i: number): boolean {
  const v = board[i];
  if (v === 0) return false;
  const r = rowIndexOf(i);
  const c = colIndexOf(i);
  const b = boxIndexOf(i);
  for (let k = 0; k < UNIT; k++) {
    const ri = r * UNIT + k;
    if (ri !== i && board[ri] === v) return true;
    const ci = k * UNIT + c;
    if (ci !== i && board[ci] === v) return true;
    const br = ((b / 3) | 0) * 3 + ((k / 3) | 0);
    const bc = (b % 3) * 3 + (k % 3);
    const bi = br * UNIT + bc;
    if (bi !== i && board[bi] === v) return true;
  }
  return false;
}

/** True if `puzzle` is a valid Sudoku (no rule conflicts among givens). */
export function isValidPuzzle(puzzle: Board): boolean {
  if (!isWellFormed(puzzle)) return false;
  return findConflicts(puzzle).size === 0;
}

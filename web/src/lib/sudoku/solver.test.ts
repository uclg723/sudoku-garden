/**
 * Tests for the Sudoku solver and validator.
 */
import { describe, it, expect } from "vitest";

import {
  solve,
  solveInPlace,
  countSolutions,
  hasUniqueSolution,
  isSolved,
  rowIndexOf,
  colIndexOf,
  boxIndexOf,
} from "@/lib/sudoku/solver";
import {
  findConflicts,
  hasConflictAt,
  isValidPuzzle,
  isWellFormed,
} from "@/lib/sudoku/validator";
import { emptyBoard, type Board } from "@/lib/sudoku/types";

/** A known-valid complete solution for sanity checks. */
const COMPLETE: Board = [
  5, 3, 4, 6, 7, 8, 9, 1, 2,
  6, 7, 2, 1, 9, 5, 3, 4, 8,
  1, 9, 8, 3, 4, 2, 5, 6, 7,
  8, 5, 9, 7, 6, 1, 4, 2, 3,
  4, 2, 6, 8, 5, 3, 7, 9, 1,
  7, 1, 3, 9, 2, 4, 8, 5, 6,
  9, 6, 1, 5, 3, 7, 2, 8, 4,
  2, 8, 7, 4, 1, 9, 6, 3, 5,
  3, 4, 5, 2, 8, 6, 1, 7, 9,
];

/** The classic puzzle derived from COMPLETE with some cells blanked. */
const PUZZLE: Board = [
  5, 3, 0, 0, 7, 0, 0, 0, 0,
  6, 0, 0, 1, 9, 5, 0, 0, 0,
  0, 9, 8, 0, 0, 0, 0, 6, 0,
  8, 0, 0, 0, 6, 0, 0, 0, 3,
  4, 0, 0, 8, 0, 3, 0, 0, 1,
  7, 0, 0, 0, 2, 0, 0, 0, 6,
  0, 6, 0, 0, 0, 0, 2, 8, 0,
  0, 0, 0, 4, 1, 9, 0, 0, 5,
  0, 0, 0, 0, 8, 0, 0, 7, 9,
];

describe("solver", () => {
  it("solves a valid puzzle", () => {
    const result = solve(PUZZLE);
    expect(result).not.toBeNull();
    expect(isSolved(result!)).toBe(true);
  });

  it("solveInPlace mutates the board", () => {
    const b = PUZZLE.slice();
    const ok = solveInPlace(b);
    expect(ok).toBe(true);
    expect(isSolved(b)).toBe(true);
  });

  it("solve does not mutate the input", () => {
    const before = PUZZLE.slice();
    solve(PUZZLE);
    expect(PUZZLE).toEqual(before);
  });

  it("returns null for an unsolvable board", () => {
    // Two 1s in the first row → no solution.
    const bad = emptyBoard();
    bad[0] = 1;
    bad[1] = 1;
    expect(solve(bad)).toBeNull();
  });

  it("isSolved true for a complete valid board", () => {
    expect(isSolved(COMPLETE)).toBe(true);
  });

  it("isSolved false for incomplete or invalid boards", () => {
    expect(isSolved(PUZZLE)).toBe(false);
    const bad = COMPLETE.slice();
    bad[0] = 1; // duplicate in row
    expect(isSolved(bad)).toBe(false);
  });
});

describe("solution counting / uniqueness", () => {
  it("counts exactly one solution for a proper puzzle", () => {
    expect(countSolutions(PUZZLE, 2)).toBe(1);
    expect(hasUniqueSolution(PUZZLE)).toBe(true);
  });

  it("detects multiple solutions for an under-constrained board", () => {
    // Empty board has many solutions; cap at 2.
    expect(countSolutions(emptyBoard(), 2)).toBe(2);
    expect(hasUniqueSolution(emptyBoard())).toBe(false);
  });

  it("counts zero solutions for an unsolvable board", () => {
    const bad = emptyBoard();
    bad[0] = 1;
    bad[1] = 1;
    expect(countSolutions(bad, 2)).toBe(0);
    expect(hasUniqueSolution(bad)).toBe(false);
  });
});

describe("index helpers", () => {
  it("row/col/box indices are correct", () => {
    expect(rowIndexOf(0)).toBe(0);
    expect(colIndexOf(0)).toBe(0);
    expect(boxIndexOf(0)).toBe(0);
    expect(rowIndexOf(10)).toBe(1);
    expect(colIndexOf(10)).toBe(1);
    expect(boxIndexOf(10)).toBe(0);
    expect(rowIndexOf(80)).toBe(8);
    expect(colIndexOf(80)).toBe(8);
    expect(boxIndexOf(40)).toBe(((4 / 3) | 0) * 3 + ((4 % 9 / 3) | 0));
  });
});

describe("validator", () => {
  it("isWellFormed accepts valid boards", () => {
    expect(isWellFormed(PUZZLE)).toBe(true);
    expect(isWellFormed(COMPLETE)).toBe(true);
    expect(isWellFormed(emptyBoard())).toBe(true);
  });

  it("isWellFormed rejects wrong length or out-of-range", () => {
    expect(isWellFormed([1, 2, 3] as unknown as Board)).toBe(false);
    const bad = emptyBoard();
    bad[0] = 10;
    expect(isWellFormed(bad)).toBe(false);
  });

  it("findConflicts detects row/column/box duplicates", () => {
    const bad = COMPLETE.slice();
    bad[0] = 6; // conflicts with bad[9]=6 in col 0
    const conflicts = findConflicts(bad);
    expect(conflicts.has(0)).toBe(true);
    expect(conflicts.has(9)).toBe(true);
  });

  it("findConflicts is empty for a valid board", () => {
    expect(findConflicts(COMPLETE).size).toBe(0);
    expect(findConflicts(PUZZLE).size).toBe(0);
  });

  it("hasConflictAt checks peers", () => {
    const bad = COMPLETE.slice();
    bad[0] = 6;
    expect(hasConflictAt(bad, 0)).toBe(true);
    expect(hasConflictAt(bad, 9)).toBe(true);
    expect(hasConflictAt(bad, 1)).toBe(false);
  });

  it("isValidPuzzle true for valid puzzles", () => {
    expect(isValidPuzzle(PUZZLE)).toBe(true);
    expect(isValidPuzzle(COMPLETE)).toBe(true);
  });

  it("isValidPuzzle false for conflicts", () => {
    const bad = PUZZLE.slice();
    bad[0] = 6; // row 0 already has 6 at index 9? Actually index 9 is row1; check col0: COMPLETE col0 had 5,6,1,8,4,7,9,2,3
    // 6 is at index 9 (row1,col0). Putting 6 at index0 (row0,col0) conflicts in col0.
    expect(isValidPuzzle(bad)).toBe(false);
  });
});

/**
 * Tests for the puzzle generator: validity, uniqueness, and difficulty
 * clue-count ranges. Uses a fixed seed for reproducibility.
 */
import { describe, it, expect } from "vitest";

import { generatePuzzle, DIFFICULTIES } from "@/lib/sudoku/generator";
import { hasUniqueSolution, isSolved, solve, isValidPuzzle } from "@/lib/sudoku";
import { Random, seedFromDate } from "@/lib/sudoku/random";
import type { Difficulty } from "@/lib/sudoku/types";

const CLUE_RANGES: Record<Difficulty, [number, number]> = {
  easy: [38, 50],
  medium: [28, 40],
  hard: [25, 35],
  expert: [22, 32],
};

function countClues(b: number[]): number {
  return b.filter((v) => v !== 0).length;
}

describe("generator", () => {
  it.each(DIFFICULTIES)("generates a valid unique puzzle for %s", (d) => {
    const rng = new Random(12345 + d.length);
    const { puzzle, solution } = generatePuzzle(d, rng);

    expect(isValidPuzzle(puzzle)).toBe(true);
    expect(hasUniqueSolution(puzzle)).toBe(true);
    expect(isSolved(solution)).toBe(true);

    // The solution of the puzzle must equal the generated solution.
    const solved = solve(puzzle);
    expect(solved).not.toBeNull();
    expect(solved).toEqual(solution);
  });

  it.each(DIFFICULTIES)("clue count falls within the expected range for %s", (d) => {
    const rng = new Random(999 + d.length);
    const { puzzle } = generatePuzzle(d, rng);
    const clues = countClues(puzzle);
    const [min, max] = CLUE_RANGES[d];
    expect(clues).toBeGreaterThanOrEqual(min);
    expect(clues).toBeLessThanOrEqual(max);
  });

  it("is deterministic for the same seed", () => {
    const a = generatePuzzle("medium", new Random(42));
    const b = generatePuzzle("medium", new Random(42));
    expect(a.puzzle).toEqual(b.puzzle);
    expect(a.solution).toEqual(b.solution);
  });

  it("produces different puzzles for different seeds", () => {
    const a = generatePuzzle("medium", new Random(1));
    const b = generatePuzzle("medium", new Random(2));
    expect(a.puzzle).not.toEqual(b.puzzle);
  });
});

describe("seedFromDate", () => {
  it("is stable for the same date", () => {
    expect(seedFromDate("2026-08-02")).toBe(seedFromDate("2026-08-02"));
  });
  it("differs for different dates", () => {
    expect(seedFromDate("2026-08-02")).not.toBe(seedFromDate("2026-08-03"));
  });
});

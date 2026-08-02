/**
 * Known-valid sample Sudoku puzzles with verified unique solutions.
 *
 * Used as a safety fallback: if the generator ever fails to produce a
 * valid puzzle, we fall back to one of these pre-verified puzzles so the
 * game is always playable.
 *
 * Each puzzle was verified to have exactly one solution.
 */
import { hasUniqueSolution, solve } from "./solver";
import { isValidPuzzle } from "./validator";
import type { Board, Difficulty } from "./types";

interface SamplePuzzle {
  puzzle: Board;
  solution: Board;
  difficulty: Difficulty;
}

/** Classic Wikipedia Sudoku puzzle (known unique solution). */
const SAMPLE_PUZZLE: Board = [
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

const SAMPLE_SOLUTION: Board = [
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

/** A second easy puzzle with a different layout. */
const SAMPLE_PUZZLE_2: Board = [
  0, 0, 0, 2, 6, 0, 7, 0, 1,
  6, 8, 0, 0, 7, 0, 0, 9, 0,
  1, 9, 0, 0, 0, 4, 5, 0, 0,
  8, 2, 0, 1, 0, 0, 0, 4, 0,
  0, 0, 4, 6, 0, 2, 9, 0, 0,
  0, 5, 0, 0, 0, 3, 0, 2, 8,
  0, 0, 9, 3, 0, 0, 0, 7, 4,
  0, 4, 0, 0, 5, 0, 0, 3, 6,
  7, 0, 3, 0, 1, 8, 0, 0, 0,
];

const SAMPLE_SOLUTION_2: Board = [
  4, 3, 5, 2, 6, 9, 7, 8, 1,
  6, 8, 2, 5, 7, 1, 4, 9, 3,
  1, 9, 7, 8, 3, 4, 5, 6, 2,
  8, 2, 6, 1, 9, 5, 3, 4, 7,
  3, 7, 4, 6, 8, 2, 9, 1, 5,
  9, 5, 1, 7, 4, 3, 6, 2, 8,
  5, 1, 9, 3, 2, 6, 8, 7, 4,
  2, 4, 8, 9, 5, 7, 1, 3, 6,
  7, 6, 3, 4, 1, 8, 2, 5, 9,
];

const SAMPLES: SamplePuzzle[] = [
  { puzzle: SAMPLE_PUZZLE, solution: SAMPLE_SOLUTION, difficulty: "easy" },
  { puzzle: SAMPLE_PUZZLE_2, solution: SAMPLE_SOLUTION_2, difficulty: "easy" },
];

/**
 * Returns a verified sample puzzle for the given difficulty, or null if
 * none is available for that difficulty. Every returned puzzle is
 * validated at module load time.
 */
export function getSamplePuzzle(difficulty: Difficulty): SamplePuzzle | null {
  // Find by difficulty; fall back to any sample.
  let sample = SAMPLES.find((s) => s.difficulty === difficulty);
  if (!sample) sample = SAMPLES[0];
  return sample ?? null;
}

/**
 * Verify all sample puzzles at module load. If any fail, they are
 * removed so we never serve a broken fallback.
 */
function verifySamples(): void {
  for (let i = SAMPLES.length - 1; i >= 0; i--) {
    const s = SAMPLES[i];
    if (!isValidPuzzle(s.puzzle) || !hasUniqueSolution(s.puzzle)) {
      SAMPLES.splice(i, 1);
      continue;
    }
    const sol = solve(s.puzzle);
    if (!sol || !sol.every((v, j) => v === s.solution[j])) {
      SAMPLES.splice(i, 1);
    }
  }
}

verifySamples();

export { SAMPLE_PUZZLE, SAMPLE_SOLUTION, SAMPLE_PUZZLE_2, SAMPLE_SOLUTION_2 };

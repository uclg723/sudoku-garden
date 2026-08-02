/**
 * Sudoku puzzle generator.
 *
 * Strategy:
 *  1. Generate a full valid solved board from a randomized backtracking fill.
 *  2. Remove cells in randomized symmetric pairs while preserving uniqueness,
 *     until the target clue count for the requested difficulty is reached
 *     (or no more removable cells exist).
 *
 * Difficulty is controlled by the number of givens (clues) left on the board:
 *   easy    → ~40–45 clues
 *   medium  → ~32–36 clues
 *   hard    → ~28–31 clues
 *   expert  → ~24–27 clues
 *
 * Every generated puzzle is verified to have exactly one solution.
 */
import { countSolutions, hasUniqueSolution, solve } from "./solver";
import { isValidPuzzle } from "./validator";
import type { Board, Difficulty } from "./types";
import { Random } from "./random";
import { getSamplePuzzle } from "./samples";

const N = 81;
const UNIT = 9;
const ALL = 0b111111111;

/** Target clue ranges per difficulty. */
const CLUE_RANGES: Record<Difficulty, [number, number]> = {
  easy: [40, 45],
  medium: [32, 36],
  hard: [28, 31],
  expert: [24, 27],
};

/** Build a full solved board with randomized digit placement. */
function generateFullBoard(rng: Random): Board {
  const board: Board = new Array(N).fill(0);
  const rows = new Array(UNIT).fill(0);
  const cols = new Array(UNIT).fill(0);
  const boxes = new Array(UNIT).fill(0);

  const fill = (i: number): boolean => {
    if (i === N) return true;
    const r = (i / UNIT) | 0;
    const c = i % UNIT;
    const b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
    const used = rows[r] | cols[c] | boxes[b];
    const candidates = ALL & ~used;
    if (candidates === 0) return false;

    const order: number[] = [];
    for (let bit = 1, d = 1; d <= 9; bit <<= 1, d++) {
      if (candidates & bit) order.push(d);
    }
    rng.shuffle(order);

    for (const d of order) {
      const bit = 1 << (d - 1);
      board[i] = d;
      rows[r] |= bit;
      cols[c] |= bit;
      boxes[b] |= bit;
      if (fill(i + 1)) return true;
      board[i] = 0;
      rows[r] &= ~bit;
      cols[c] &= ~bit;
      boxes[b] &= ~bit;
    }
    return false;
  };

  fill(0);
  return board;
}

/** Mirror index for 180° rotational symmetry. */
function mirror(i: number): number {
  return N - 1 - i;
}

/**
 * Generate a puzzle for the given difficulty using `rng`.
 * Returns `{ puzzle, solution }` where puzzle has a unique solution.
 */
export function generatePuzzle(difficulty: Difficulty, rng: Random): {
  puzzle: Board;
  solution: Board;
} {
  const solution = generateFullBoard(rng);
  const puzzle = solution.slice();

  const [minClues, maxClues] = CLUE_RANGES[difficulty];
  const target = rng.nextInt(minClues, maxClues);

  // Build a randomized list of cell indices, ordered so we attempt
  // removal in symmetric pairs.
  const order: number[] = Array.from({ length: N }, (_, i) => i);
  rng.shuffle(order);

  let clues = N;
  const tried = new Set<number>();

  for (const i of order) {
    if (clues <= target) break;
    if (tried.has(i)) continue;
    if (puzzle[i] === 0) continue;

    const m = mirror(i);
    const removeBoth = i !== m && puzzle[m] !== 0;
    const snapshot = puzzle.slice();

    puzzle[i] = 0;
    if (removeBoth) puzzle[m] = 0;

    if (countSolutions(puzzle, 2) === 1) {
      clues -= removeBoth ? 2 : 1;
      tried.add(i);
      tried.add(m);
    } else {
      // Restore — removal broke uniqueness.
      for (let k = 0; k < N; k++) puzzle[k] = snapshot[k];
      tried.add(i);
    }
  }

  // Final validation: confirm the generated puzzle is valid, has a unique
  // solution, and that solution matches what we computed. If anything fails,
  // fall back to a pre-verified sample puzzle so the game is always playable.
  if (!isValidPuzzle(puzzle) || !hasUniqueSolution(puzzle)) {
    return getSamplePuzzleSafe(difficulty);
  }
  const verifySol = solve(puzzle);
  if (!verifySol || !verifySol.every((v, j) => v === solution[j])) {
    return getSamplePuzzleSafe(difficulty);
  }

  return { puzzle, solution };
}

/** Fallback: return a verified sample puzzle, or a trivially valid one. */
function getSamplePuzzleSafe(difficulty: Difficulty): {
  puzzle: Board;
  solution: Board;
} {
  const sample = getSamplePuzzle(difficulty);
  if (sample) {
    return { puzzle: sample.puzzle.slice(), solution: sample.solution.slice() };
  }
  // Ultimate fallback: return the first sample regardless of difficulty.
  const anySample = getSamplePuzzle("easy");
  if (anySample) {
    return { puzzle: anySample.puzzle.slice(), solution: anySample.solution.slice() };
  }
  // This should never happen, but throw clearly if it does.
  throw new Error("No valid puzzles available");
}

/** Difficulty keys in display order. */
export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard", "expert"];

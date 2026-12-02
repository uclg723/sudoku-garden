// Sudoku generation with an equal-blanks-per-digit guarantee, so every player
// in a shared-board match fills exactly as many cells as their rivals.

export type Grid = number[]; // 81 cells, 0 = empty

function shuffled<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function boxIndex(cell: number): number {
  const r = Math.floor(cell / 9);
  const c = cell % 9;
  return Math.floor(r / 3) * 3 + Math.floor(c / 3);
}

function canPlace(grid: Grid, cell: number, digit: number): boolean {
  const r = Math.floor(cell / 9);
  const c = cell % 9;
  for (let i = 0; i < 9; i += 1) {
    if (grid[r * 9 + i] === digit || grid[i * 9 + c] === digit) return false;
  }
  const br = Math.floor(r / 3) * 3;
  const bc = Math.floor(c / 3) * 3;
  for (let dr = 0; dr < 3; dr += 1) {
    for (let dc = 0; dc < 3; dc += 1) {
      if (grid[(br + dr) * 9 + bc + dc] === digit) return false;
    }
  }
  return true;
}

function fillGrid(grid: Grid, first: number): boolean {
  if (first === 81) return true;
  let cell = first;
  while (cell < 81 && grid[cell] !== 0) cell += 1;
  if (cell === 81) return true;
  for (const d of shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
    if (canPlace(grid, cell, d)) {
      grid[cell] = d;
      if (fillGrid(grid, cell + 1)) return true;
      grid[cell] = 0;
    }
  }
  return false;
}

export function generateSolution(): Grid {
  const grid: Grid = Array(81).fill(0);
  if (!fillGrid(grid, 0)) throw new Error("unreachable");
  return grid;
}

/** Counts solutions up to `limit` (2 = "is it unique?"). */
export function countSolutions(grid: Grid, limit = 2): number {
  let count = 0;

  const walk = (g: Grid): void => {
    if (count >= limit) return;
    let best = -1;
    let bestDigits: number[] = [];
    for (let cell = 0; cell < 81; cell += 1) {
      if (g[cell] !== 0) continue;
      const ok: number[] = [];
      for (let d = 1; d <= 9; d += 1) if (canPlace(g, cell, d)) ok.push(d);
      if (ok.length === 0) return;
      if (best === -1 || ok.length < bestDigits.length) {
        best = cell;
        bestDigits = ok;
        if (ok.length === 1) break;
      }
    }
    if (best === -1) {
      count += 1;
      return;
    }
    for (const d of bestDigits) {
      g[best] = d;
      walk(g);
      g[best] = 0;
      if (count >= limit) return;
    }
  };

  walk(grid.slice());
  return count;
}

/**
 * Removes exactly `blanksPerDigit` cells of every digit in `claimed`
 * (digits nobody claimed keep all their cells as givens).
 * Returns null when no unique-solution puzzle was found this attempt.
 */
export function makeBalancedPuzzle(
  solution: Grid,
  blanksPerDigit: number,
  claimed: number[], // digits players will fill; empty array = every digit (race mode)
): Grid | null {
  const puzzle = solution.slice();
  for (const digit of (claimed.length ? claimed : [1, 2, 3, 4, 5, 6, 7, 8, 9])) {
    const positions: number[] = [];
    for (let cell = 0; cell < 81; cell += 1) if (solution[cell] === digit) positions.push(cell);
    for (const cell of shuffled(positions).slice(0, blanksPerDigit)) puzzle[cell] = 0;
  }
  return countSolutions(puzzle) === 1 ? puzzle : null;
}

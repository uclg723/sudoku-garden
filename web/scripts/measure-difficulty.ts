// Measures how many clues each difficulty level actually produces.
import { generatePuzzle, DIFFICULTIES } from "../src/lib/sudoku/generator";
import { Random } from "../src/lib/sudoku/random";

for (const d of DIFFICULTIES) {
  const counts: number[] = [];
  const t0 = performance.now();
  for (let s = 1; s <= 40; s++) {
    const { puzzle } = generatePuzzle(d, new Random(s * 7919));
    counts.push(puzzle.filter((v) => v !== 0).length);
  }
  const ms = (performance.now() - t0) / 40;
  counts.sort((a, b) => a - b);
  console.log(d, "clues min", counts[0], "median", counts[20], "max", counts[39], `avg ${ms.toFixed(0)}ms`);
}

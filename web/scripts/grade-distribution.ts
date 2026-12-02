// Prints the technique-tier distribution of generated puzzles per difficulty.
import { generatePuzzle, DIFFICULTIES } from "../src/lib/sudoku/generator";
import { gradePuzzle } from "../src/lib/sudoku/grader";
import { Random } from "../src/lib/sudoku/random";

const n = Number(process.argv[2] ?? 200);
for (const d of DIFFICULTIES) {
  const tiers = [0, 0, 0, 0, 0];
  let ms = 0;
  for (let s = 1; s <= n; s++) {
    const t0 = performance.now();
    const { puzzle } = generatePuzzle(d, new Random(s * 7919 + 13));
    ms += performance.now() - t0;
    tiers[gradePuzzle(puzzle).tier]++;
  }
  console.log(d.padEnd(7), "tier1", tiers[1], "tier2", tiers[2], "tier3", tiers[3], "tier4", tiers[4], `avg gen ${(ms / n).toFixed(1)}ms`);
}

/**
 * Human-style difficulty grader.
 *
 * Solves a puzzle using only techniques a person would use, from simplest to
 * hardest, and reports the hardest tier it needed:
 *
 *   1 — singles: naked single, hidden single
 *   2 — intersections and pairs: pointing / box-line reduction, naked pair, hidden pair
 *   3 — advanced: naked triple, hidden triple, X-Wing, Swordfish
 *   4 — beyond the above (chains, trial and error)
 *
 * The grader never guesses, so a tier-4 result means "not solvable with the
 * techniques above", which is exactly what makes a puzzle feel Expert.
 */
import type { Board } from "./types";

export type Tier = 1 | 2 | 3 | 4;

export interface Grade {
  tier: Tier;
  /** How many steps of each tier the solve used (index 1..3). */
  steps: [number, number, number, number];
}

const ALL = 0x1ff;

const ROWS: number[][] = [];
const COLS: number[][] = [];
const BOXES: number[][] = [];
for (let u = 0; u < 9; u++) {
  ROWS.push(Array.from({ length: 9 }, (_, k) => u * 9 + k));
  COLS.push(Array.from({ length: 9 }, (_, k) => k * 9 + u));
  const br = ((u / 3) | 0) * 3;
  const bc = (u % 3) * 3;
  BOXES.push(Array.from({ length: 9 }, (_, k) => (br + ((k / 3) | 0)) * 9 + bc + (k % 3)));
}
const UNITS = [...ROWS, ...COLS, ...BOXES];
const PEERS: number[][] = Array.from({ length: 81 }, (_, i) => {
  const r = (i / 9) | 0;
  const c = i % 9;
  const b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
  const set = new Set([...ROWS[r], ...COLS[c], ...BOXES[b]]);
  set.delete(i);
  return [...set];
});

function popcount(x: number): number {
  let n = 0;
  while (x) {
    x &= x - 1;
    n++;
  }
  return n;
}

function bitOf(d: number): number {
  return 1 << (d - 1);
}

function digitOf(bit: number): number {
  return 31 - Math.clz32(bit) + 1;
}

class State {
  values: number[];
  cands: number[];

  constructor(board: Board) {
    this.values = board.slice();
    this.cands = new Array(81).fill(0);
    for (let i = 0; i < 81; i++) {
      if (this.values[i]) continue;
      let used = 0;
      for (const p of PEERS[i]) if (this.values[p]) used |= bitOf(this.values[p]);
      this.cands[i] = ALL & ~used;
    }
  }

  place(i: number, d: number): void {
    this.values[i] = d;
    this.cands[i] = 0;
    const bit = bitOf(d);
    for (const p of PEERS[i]) this.cands[p] &= ~bit;
  }

  solved(): boolean {
    return this.values.every((v) => v !== 0);
  }

  broken(): boolean {
    for (let i = 0; i < 81; i++) if (!this.values[i] && this.cands[i] === 0) return true;
    return false;
  }

  /** Remove `mask` from cell `i`; returns true if anything changed. */
  eliminate(i: number, mask: number): boolean {
    if (this.values[i] || !(this.cands[i] & mask)) return false;
    this.cands[i] &= ~mask;
    return true;
  }
}

// ---- Tier 1 ----

function nakedSingle(s: State): boolean {
  for (let i = 0; i < 81; i++) {
    if (!s.values[i] && popcount(s.cands[i]) === 1) {
      s.place(i, digitOf(s.cands[i]));
      return true;
    }
  }
  return false;
}

function hiddenSingle(s: State): boolean {
  for (const unit of UNITS) {
    for (let d = 1; d <= 9; d++) {
      const bit = bitOf(d);
      let spot = -1;
      let count = 0;
      for (const i of unit) {
        if (s.values[i] === d) {
          count = -1;
          break;
        }
        if (s.cands[i] & bit) {
          count++;
          spot = i;
        }
      }
      if (count === 1) {
        s.place(spot, d);
        return true;
      }
    }
  }
  return false;
}

// ---- Tier 2 ----

/** Pointing pairs/triples and box-line reduction. */
function intersections(s: State): boolean {
  let changed = false;
  for (let b = 0; b < 9; b++) {
    const box = BOXES[b];
    for (let d = 1; d <= 9; d++) {
      const bit = bitOf(d);
      const spots = box.filter((i) => s.cands[i] & bit);
      if (spots.length < 2) continue;
      const rows = new Set(spots.map((i) => (i / 9) | 0));
      const cols = new Set(spots.map((i) => i % 9));
      if (rows.size === 1) {
        const r = spots[0] / 9 | 0;
        for (const i of ROWS[r]) if (!box.includes(i) && s.eliminate(i, bit)) changed = true;
      }
      if (cols.size === 1) {
        const c = spots[0] % 9;
        for (const i of COLS[c]) if (!box.includes(i) && s.eliminate(i, bit)) changed = true;
      }
    }
  }
  if (changed) return true;
  // Box-line reduction: a digit in a row/col confined to one box.
  for (const line of [...ROWS, ...COLS]) {
    for (let d = 1; d <= 9; d++) {
      const bit = bitOf(d);
      const spots = line.filter((i) => s.cands[i] & bit);
      if (spots.length < 2) continue;
      const boxIds = new Set(spots.map((i) => ((((i / 9) | 0) / 3) | 0) * 3 + (((i % 9) / 3) | 0)));
      if (boxIds.size !== 1) continue;
      const box = BOXES[[...boxIds][0]];
      for (const i of box) if (!line.includes(i) && s.eliminate(i, bit)) changed = true;
    }
  }
  return changed;
}

/** Naked subsets of size n: n cells whose candidates together are exactly n digits. */
function nakedSubset(s: State, n: number): boolean {
  let changed = false;
  for (const unit of UNITS) {
    const open = unit.filter((i) => !s.values[i] && popcount(s.cands[i]) <= n);
    const combos = combinations(open, n);
    for (const combo of combos) {
      let mask = 0;
      for (const i of combo) mask |= s.cands[i];
      if (popcount(mask) !== n) continue;
      for (const i of unit) {
        if (combo.includes(i)) continue;
        if (s.eliminate(i, mask)) changed = true;
      }
      if (changed) return true;
    }
  }
  return changed;
}

/** Hidden subsets of size n: n digits confined to the same n cells of a unit. */
function hiddenSubset(s: State, n: number): boolean {
  for (const unit of UNITS) {
    const digits: number[] = [];
    const where: Record<number, number[]> = {};
    for (let d = 1; d <= 9; d++) {
      const spots = unit.filter((i) => s.cands[i] & bitOf(d));
      if (spots.length >= 2 && spots.length <= n) {
        digits.push(d);
        where[d] = spots;
      }
    }
    for (const combo of combinations(digits, n)) {
      const cells = new Set<number>();
      for (const d of combo) for (const i of where[d]) cells.add(i);
      if (cells.size !== n) continue;
      let keep = 0;
      for (const d of combo) keep |= bitOf(d);
      let changed = false;
      for (const i of cells) if (s.eliminate(i, ALL & ~keep)) changed = true;
      if (changed) return true;
    }
  }
  return false;
}

// ---- Tier 3 ----

/** X-Wing (n=2) and Swordfish (n=3) on rows and columns. */
function fish(s: State, n: number): boolean {
  for (const [bases, covers] of [
    [ROWS, COLS],
    [COLS, ROWS],
  ] as const) {
    for (let d = 1; d <= 9; d++) {
      const bit = bitOf(d);
      const lines: { idx: number; pos: number }[] = [];
      for (let u = 0; u < 9; u++) {
        let pos = 0;
        let cnt = 0;
        for (let k = 0; k < 9; k++) {
          if (bases[u][k] !== undefined && s.cands[bases[u][k]] & bit) {
            pos |= 1 << k;
            cnt++;
          }
        }
        if (cnt >= 2 && cnt <= n) lines.push({ idx: u, pos });
      }
      for (const combo of combinations(lines, n)) {
        let pos = 0;
        for (const l of combo) pos |= l.pos;
        if (popcount(pos) !== n) continue;
        const baseIdx = new Set(combo.map((l) => l.idx));
        let changed = false;
        for (let k = 0; k < 9; k++) {
          if (!(pos & (1 << k))) continue;
          for (let u = 0; u < 9; u++) {
            if (baseIdx.has(u)) continue;
            if (s.eliminate(covers[k][u], bit)) changed = true;
          }
        }
        if (changed) return true;
      }
    }
  }
  return false;
}

function combinations<T>(items: T[], n: number): T[][] {
  const out: T[][] = [];
  const pick = (start: number, acc: T[]) => {
    if (acc.length === n) {
      out.push(acc.slice());
      return;
    }
    for (let i = start; i < items.length; i++) {
      acc.push(items[i]);
      pick(i + 1, acc);
      acc.pop();
    }
  };
  pick(0, []);
  return out;
}

/** Grade a puzzle by the hardest human technique its solve requires. */
export function gradePuzzle(board: Board): Grade {
  const s = new State(board);
  const steps: Grade["steps"] = [0, 0, 0, 0];
  let tier: Tier = 1;

  while (!s.solved()) {
    if (s.broken()) return { tier: 4, steps };
    if (nakedSingle(s) || hiddenSingle(s)) {
      steps[1]++;
      continue;
    }
    if (intersections(s) || nakedSubset(s, 2) || hiddenSubset(s, 2)) {
      steps[2]++;
      if (tier < 2) tier = 2;
      continue;
    }
    if (nakedSubset(s, 3) || hiddenSubset(s, 3) || fish(s, 2) || fish(s, 3)) {
      steps[3]++;
      if (tier < 3) tier = 3;
      continue;
    }
    return { tier: 4, steps };
  }
  return { tier, steps };
}

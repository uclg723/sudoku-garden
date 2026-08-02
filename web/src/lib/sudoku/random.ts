/**
 * Seeded pseudo-random number generator (mulberry32).
 *
 * Deterministic given the same seed — used for reproducible daily
 * puzzles and test stability.
 */
export class Random {
  private state: number;

  constructor(seed: number) {
    // Normalize seed to a 32-bit unsigned int.
    this.state = seed >>> 0;
  }

  /** Next 32-bit unsigned int. */
  nextUint(): number {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  /** Float in [0, 1). */
  next(): number {
    return this.nextUint() / 4294967296;
  }

  /** Integer in [min, max] inclusive. */
  nextInt(min: number, max: number): number {
    if (max < min) return min;
    return min + (this.nextUint() % (max - min + 1));
  }

  /** Shuffle an array in place (Fisher–Yates). Returns the same array. */
  shuffle<T>(arr: T[]): T[] {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = this.nextInt(0, i);
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }
}

/**
 * Derive a stable numeric seed from a YYYY-MM-DD date string.
 * Used so every player gets the same daily puzzle.
 */
export function seedFromDate(dateStr: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < dateStr.length; i++) {
    h ^= dateStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Today's date as YYYY-MM-DD (local time). */
export function todayDateStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * LocalStorage helpers with JSON (de)serialization and graceful fallbacks.
 *
 * All persistence in the app flows through these tiny utilities so that
 * storage keys stay centralized and read errors never crash the UI.
 */

const PREFIX = "sudoku-garden:";

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJSON<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Ignore quota / serialization errors — the game stays playable.
  }
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    // ignore
  }
}

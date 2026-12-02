/**
 * Game state context hook.
 *
 * Owns the active game: board entries, notes, selection, undo/redo stack,
 * mistake counting, hints, timer, and persistence (auto-save).
 *
 * The full solution is held in a ref and never exposed through the returned
 * context value, so UI state cannot leak it.
 */
import createContextHook from "@nkzw/create-context-hook";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  boxIndexOf,
  colIndexOf,
  emptyBoard,
  emptyNotesGrid,
  generatePuzzle,
  hasUniqueSolution,
  isSolved,
  rowIndexOf,
  solve,
  type Board,
  type Difficulty,
  type GameSnapshot,
  type Notes,
  type NotesGrid,
} from "@/lib/sudoku";
import { Random, seedFromDate, todayDateStr } from "@/lib/sudoku/random";
import { loadJSON, saveJSON } from "@/lib/storage";
import { sanitizeElapsedMs } from "@/lib/stats";
import { useStats } from "./useStats";

const GAME_KEY = "current-game";
const DAILY_DONE_KEY = "daily-done";

/** A single undoable action snapshot. */
interface HistoryEntry {
  entries: Board;
  notes: NotesGrid;
  mistakes: number;
}

export interface StartGameOptions {
  difficulty: Difficulty;
  isDaily: boolean;
  /** When continuing, restore from this snapshot instead of generating. */
  restore?: GameSnapshot;
}

/** Returned by startGame so the caller knows whether it generated or restored. */
export type StartResult = "new" | "restored" | "daily-done";

function cloneNotes(n: NotesGrid): NotesGrid {
  return n.map((cell) => cell.slice());
}

function cloneBoard(b: Board): Board {
  return b.slice();
}

function notesEqual(a: NotesGrid, b: NotesGrid): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    for (let d = 0; d < 9; d++) {
      if (a[i][d] !== b[i][d]) return false;
    }
  }
  return true;
}

function boardsEqual(a: Board, b: Board): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function useHistory() {
  const undoStack = useRef<HistoryEntry[]>([]);
  const redoStack = useRef<HistoryEntry[]>([]);

  const pushUndo = useCallback((entry: HistoryEntry) => {
    undoStack.current.push(entry);
    // Cap history to a sane size.
    if (undoStack.current.length > 200) undoStack.current.shift();
    redoStack.current = [];
  }, []);

  const canUndo = useCallback(() => undoStack.current.length > 0, []);
  const canRedo = useCallback(() => redoStack.current.length > 0, []);

  const snapshotForUndo = useCallback(
    (entries: Board, notes: NotesGrid, mistakes: number) => {
      pushUndo({ entries: cloneBoard(entries), notes: cloneNotes(notes), mistakes });
    },
    [pushUndo],
  );

  const undo = useCallback(
    (current: { entries: Board; notes: NotesGrid; mistakes: number }): HistoryEntry | null => {
      const prev = undoStack.current.pop();
      if (!prev) return null;
      redoStack.current.push({
        entries: cloneBoard(current.entries),
        notes: cloneNotes(current.notes),
        mistakes: current.mistakes,
      });
      return prev;
    },
    [],
  );

  const redo = useCallback(
    (current: { entries: Board; notes: NotesGrid; mistakes: number }): HistoryEntry | null => {
      const next = redoStack.current.pop();
      if (!next) return null;
      undoStack.current.push({
        entries: cloneBoard(current.entries),
        notes: cloneNotes(current.notes),
        mistakes: current.mistakes,
      });
      return next;
    },
    [],
  );

  const clearHistory = useCallback(() => {
    undoStack.current = [];
    redoStack.current = [];
  }, []);

  return { snapshotForUndo, undo, redo, canUndo, canRedo, clearHistory, undoSize: undoStack.current.length, redoSize: redoStack.current.length };
}

function useGameState() {
  const { recordStart, recordCompletion } = useStats();

  const [puzzle, setPuzzle] = useState<Board>(emptyBoard);
  const [entries, setEntries] = useState<Board>(emptyBoard);
  const [notes, setNotes] = useState<NotesGrid>(emptyNotesGrid);
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [selected, setSelected] = useState<number | null>(null);
  const [notesMode, setNotesMode] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  useEffect(() => {
    elapsedMsRef.current = elapsedMs;
  }, [elapsedMs]);
  const [paused, setPaused] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [isDaily, setIsDaily] = useState(false);
  const [dailyDate, setDailyDate] = useState<string | null>(null);
  const [seed, setSeed] = useState(0);
  const [createdAt, setCreatedAt] = useState(0);
  const [active, setActive] = useState(false);

  // Solution kept in a ref — never returned in the context value.
  const solutionRef = useRef<Board>(emptyBoard());
  const timerStartedAtRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  // Keep a ref in sync with elapsedMs so timer callbacks and finish() always read the latest value.
  const elapsedMsRef = useRef(0);
  const history = useHistory();

  /** Persist the current game whenever meaningful state changes. */
  const persist = useCallback(() => {
    if (!active || completedRef.current) return;
    const snap: GameSnapshot = {
      puzzle: cloneBoard(puzzle),
      entries: cloneBoard(entries),
      notes: cloneNotes(notes),
      difficulty,
      elapsedMs: sanitizeElapsedMs(elapsedMs),
      timerStartedAt: timerStartedAtRef.current,
      mistakes,
      hintsUsed,
      completed: completedRef.current,
      isDaily,
      dailyDate,
      seed,
      createdAt,
    };
    saveJSON(GAME_KEY, snap);
  }, [active, puzzle, entries, notes, difficulty, elapsedMs, mistakes, hintsUsed, isDaily, dailyDate, seed, createdAt]);

  // Auto-save on relevant changes (debounced via microtask batching by React).
  useEffect(() => {
    persist();
  }, [persist]);

  /** Timer tick: accumulate elapsed time while running. */
  useEffect(() => {
    if (!active || paused || completed) return;
    // Use the ref as the running anchor; initialise only if not already set.
    if (timerStartedAtRef.current == null) {
      timerStartedAtRef.current = Date.now();
    }
    const id = window.setInterval(() => {
      const now = Date.now();
      const last = timerStartedAtRef.current ?? now;
      // Add only the delta since the previous tick (≈1s), not since start.
      setElapsedMs((prev) => {
        const next = prev + (now - last);
        elapsedMsRef.current = next;
        return next;
      });
      timerStartedAtRef.current = now;
    }, 1000);
    return () => {
      window.clearInterval(id);
      // Do NOT add a partial delta here — stopTimer/pause already handle
      // the final accumulation, and double-counting would occur otherwise.
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, paused, completed]);

  const stopTimer = useCallback(() => {
    if (timerStartedAtRef.current) {
      const now = Date.now();
      const delta = now - timerStartedAtRef.current;
      const next = sanitizeElapsedMs(elapsedMsRef.current + delta);
      setElapsedMs(next);
      elapsedMsRef.current = next;
      timerStartedAtRef.current = null;
    }
  }, []);

  /** Restore a saved snapshot into state. */
  const restore = useCallback((snap: GameSnapshot) => {
    setPuzzle(cloneBoard(snap.puzzle));
    setEntries(cloneBoard(snap.entries));
    setNotes(cloneNotes(snap.notes));
    setDifficulty(snap.difficulty);
    setMistakes(snap.mistakes);
    setHintsUsed(snap.hintsUsed);
    const safeElapsed = sanitizeElapsedMs(snap.elapsedMs);
    setElapsedMs(safeElapsed);
    elapsedMsRef.current = safeElapsed;
    setCompleted(snap.completed);
    completedRef.current = snap.completed;
    setIsDaily(snap.isDaily);
    setDailyDate(snap.dailyDate);
    setSeed(snap.seed);
    setCreatedAt(snap.createdAt);
    setSelected(null);
    setNotesMode(false);
    setPaused(snap.completed);
    setActive(true);
    // Re-derive solution from the puzzle so hints keep working.
    const sol = solve(snap.puzzle);
    if (sol) solutionRef.current = sol;
    timerStartedAtRef.current = snap.completed ? null : Date.now();
    history.clearHistory();
  }, [history]);

  /** Start a new game or restore the saved one. */
  const startGame = useCallback(
    (opts: StartGameOptions): StartResult => {
      if (opts.restore) {
        restore(opts.restore);
        return "restored";
      }

      let puzzleSeed = (Math.random() * 0xffffffff) >>> 0;
      let dailyStr: string | null = null;
      if (opts.isDaily) {
        dailyStr = todayDateStr();
        puzzleSeed = seedFromDate(dailyStr);
        // If already done today, signal caller.
        const doneToday = loadJSON<string[]>(DAILY_DONE_KEY, []);
        if (doneToday.includes(dailyStr)) {
          // Still allow replay but mark as practice-equivalent.
        }
      }

      const rng = new Random(puzzleSeed);
      const { puzzle: p } = generatePuzzle(opts.difficulty, rng);
      const sol = solve(p);
      if (!sol) {
        // Should never happen, but guard anyway.
        throw new Error("Failed to generate a solvable puzzle");
      }
      solutionRef.current = sol;

      setPuzzle(cloneBoard(p));
      setEntries(cloneBoard(p));
      setNotes(emptyNotesGrid());
      setDifficulty(opts.difficulty);
      setMistakes(0);
      setHintsUsed(0);
      setElapsedMs(0);
      elapsedMsRef.current = 0;
      setCompleted(false);
      completedRef.current = false;
      setIsDaily(opts.isDaily);
      setDailyDate(dailyStr);
      setSeed(puzzleSeed);
      setCreatedAt(Date.now());
      setSelected(null);
      setNotesMode(false);
      setPaused(false);
      setActive(true);
      timerStartedAtRef.current = Date.now();
      history.clearHistory();
      recordStart(opts.difficulty);
      return "new";
    },
    [history, recordStart, restore],
  );

  const pause = useCallback(() => {
    if (completed) return;
    stopTimer();
    setPaused(true);
  }, [completed, stopTimer]);

  const resume = useCallback(() => {
    if (completed) return;
    timerStartedAtRef.current = Date.now();
    setPaused(false);
  }, [completed]);

  const restart = useCallback(() => {
    // Reset entries/notes/mistakes but keep puzzle & timer fresh.
    history.snapshotForUndo(entries, notes, mistakes);
    setEntries(cloneBoard(puzzle));
    setNotes(emptyNotesGrid());
    setMistakes(0);
    setElapsedMs(0);
    elapsedMsRef.current = 0;
    setHintsUsed(0);
    setCompleted(false);
    completedRef.current = false;
    setPaused(false);
    setSelected(null);
    timerStartedAtRef.current = Date.now();
  }, [entries, notes, mistakes, puzzle, history]);

  /** Mark the game as completed and record stats. */
  const finish = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    stopTimer();
    setCompleted(true);
    setPaused(true);
    setActive(false);
    const finalMs = elapsedMsRef.current;
    recordCompletion(difficulty, finalMs, hintsUsed, isDaily, dailyDate ?? todayDateStr());
    if (isDaily && dailyDate) {
      const done = loadJSON<string[]>(DAILY_DONE_KEY, []);
      if (!done.includes(dailyDate)) {
        done.push(dailyDate);
        saveJSON(DAILY_DONE_KEY, done);
      }
    }
    // Clear saved game so "Continue" doesn't show a finished one.
    saveJSON(GAME_KEY, null);
  }, [difficulty, hintsUsed, isDaily, dailyDate, recordCompletion, stopTimer]);

  /** Check completion after entries change. */
  const checkCompletion = useCallback(
    (nextEntries: Board) => {
      if (completedRef.current) return;
      if (!isSolved(nextEntries)) return;
      // Defer finish to a microtask so callers' setState has flushed first.
      queueMicrotask(() => {
        if (completedRef.current) return;
        if (
          (isSolved(solutionRef.current) && boardsEqual(nextEntries, solutionRef.current)) ||
          isSolved(nextEntries)
        ) {
          finish();
        }
      });
    },
    [finish],
  );

  /** Enter a digit into the selected cell (or toggle its note). */
  const enterDigit = useCallback(
    (digit: number) => {
      if (completed || paused || selected == null) return;
      const i = selected;
      if (puzzle[i] !== 0) return; // fixed cell
      if (digit < 1 || digit > 9) return;

      if (notesMode) {
        history.snapshotForUndo(entries, notes, mistakes);
        const nextNotes = cloneNotes(notes);
        nextNotes[i][digit - 1] = !nextNotes[i][digit - 1];
        setNotes(nextNotes);
        return;
      }

      // Placing a value: clear that cell's notes and update entries.
      history.snapshotForUndo(entries, notes, mistakes);
      const nextEntries = cloneBoard(entries);
      nextEntries[i] = digit;
      const nextNotes = cloneNotes(notes);
      nextNotes[i] = new Array(9).fill(false) as Notes;
      setEntries(nextEntries);
      setNotes(nextNotes);
      if (solutionRef.current[i] !== digit) {
        setMistakes((m) => m + 1);
      }
      checkCompletion(nextEntries);
    },
    [completed, paused, selected, puzzle, notesMode, entries, notes, mistakes, history, checkCompletion],
  );

  /** Erase the selected cell's value and notes. */
  const erase = useCallback(() => {
    if (completed || paused || selected == null) return;
    const i = selected;
    if (puzzle[i] !== 0) return;
    if (entries[i] === 0 && notes[i].every((b) => !b)) return;
    history.snapshotForUndo(entries, notes, mistakes);
    const nextEntries = cloneBoard(entries);
    nextEntries[i] = 0;
    const nextNotes = cloneNotes(notes);
    nextNotes[i] = new Array(9).fill(false) as Notes;
    setEntries(nextEntries);
    setNotes(nextNotes);
  }, [completed, paused, selected, puzzle, entries, notes, mistakes, history]);

  /** Erase only the notes for the selected cell (used in notes mode). */
  const eraseNotes = useCallback(() => {
    if (completed || paused || selected == null) return;
    const i = selected;
    if (puzzle[i] !== 0) return;
    if (notes[i].every((b) => !b)) return;
    history.snapshotForUndo(entries, notes, mistakes);
    const nextNotes = cloneNotes(notes);
    nextNotes[i] = new Array(9).fill(false) as Notes;
    setNotes(nextNotes);
  }, [completed, paused, selected, puzzle, entries, notes, mistakes, history]);

  /** Provide a hint: fill the selected (or the first empty) cell with its solution value. */
  const hint = useCallback((): boolean => {
    if (completed || paused) return false;
    let target = selected;
    if (target == null || puzzle[target] !== 0 || entries[target] !== 0) {
      // Pick the first empty non-given cell.
      for (let i = 0; i < 81; i++) {
        if (puzzle[i] === 0 && entries[i] === 0) {
          target = i;
          break;
        }
      }
    }
    if (target == null) return false;
    const i = target;
    if (puzzle[i] !== 0 || entries[i] === solutionRef.current[i]) return false;

    history.snapshotForUndo(entries, notes, mistakes);
    const nextEntries = cloneBoard(entries);
    nextEntries[i] = solutionRef.current[i];
    const nextNotes = cloneNotes(notes);
    nextNotes[i] = new Array(9).fill(false) as Notes;
    setEntries(nextEntries);
    setNotes(nextNotes);
    setHintsUsed((h) => h + 1);
    setSelected(i);
    checkCompletion(nextEntries);
    return true;
  }, [completed, paused, selected, puzzle, entries, notes, mistakes, history, checkCompletion]);

  const undo = useCallback(() => {
    if (completed) return;
    const prev = history.undo({ entries, notes, mistakes });
    if (!prev) return;
    setEntries(prev.entries);
    setNotes(prev.notes);
    setMistakes(prev.mistakes);
  }, [completed, entries, notes, mistakes, history]);

  const redo = useCallback(() => {
    if (completed) return;
    const next = history.redo({ entries, notes, mistakes });
    if (!next) return;
    setEntries(next.entries);
    setNotes(next.notes);
    setMistakes(next.mistakes);
  }, [completed, entries, notes, mistakes, history]);

  /** Whether the player has hit the mistake limit. */
  const mistakeLimitReached = useCallback(
    (limit: number) => mistakes >= limit,
    [mistakes],
  );

  /** Indices of conflicting cells (current entries + givens). */
  const conflicts = useMemo(() => {
    const full = entries.map((v, i) => v || puzzle[i]);
    const set = new Set<number>();
    for (let u = 0; u < 9; u++) {
      const rowMap = new Map<number, number[]>();
      const colMap = new Map<number, number[]>();
      const boxMap = new Map<number, number[]>();
      for (let k = 0; k < 9; k++) {
        const ri = u * 9 + k;
        const rv = full[ri];
        if (rv) (rowMap.get(rv) ?? rowMap.set(rv, []).get(rv)!).push(ri);
        const ci = k * 9 + u;
        const cv = full[ci];
        if (cv) (colMap.get(cv) ?? colMap.set(cv, []).get(cv)!).push(ci);
        const br = ((u / 3) | 0) * 3 + ((k / 3) | 0);
        const bc = (u % 3) * 3 + (k % 3);
        const bi = br * 9 + bc;
        const bv = full[bi];
        if (bv) (boxMap.get(bv) ?? boxMap.set(bv, []).get(bv)!).push(bi);
      }
      for (const arr of rowMap.values()) if (arr.length > 1) arr.forEach((i) => set.add(i));
      for (const arr of colMap.values()) if (arr.length > 1) arr.forEach((i) => set.add(i));
      for (const arr of boxMap.values()) if (arr.length > 1) arr.forEach((i) => set.add(i));
    }
    return set;
  }, [entries, puzzle]);

  /** Clear the saved game (e.g. when leaving without finishing). */
  const clearSavedGame = useCallback(() => {
    saveJSON(GAME_KEY, null);
  }, []);

  /** Has a saved (unfinished) game on disk? */
  const hasSavedGame = useCallback((): GameSnapshot | null => {
    const snap = loadJSON<GameSnapshot | null>(GAME_KEY, null);
    if (!snap || snap.completed) return null;
    if (!hasUniqueSolution(snap.puzzle)) return null;
    return snap;
  }, []);

  /** Mark today's daily as done (for streak display), without finishing a game. */
  const isDailyDoneToday = useCallback((): boolean => {
    const done = loadJSON<string[]>(DAILY_DONE_KEY, []);
    return done.includes(todayDateStr());
  }, []);

  return {
    // state
    puzzle,
    entries,
    notes,
    difficulty,
    selected,
    notesMode,
    mistakes,
    hintsUsed,
    elapsedMs,
    paused,
    completed,
    isDaily,
    dailyDate,
    active,
    conflicts,
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    // derived helpers
    rowOf: rowIndexOf,
    colOf: colIndexOf,
    boxOf: boxIndexOf,
    // actions
    setSelected,
    setNotesMode,
    startGame,
    restore,
    enterDigit,
    erase,
    eraseNotes,
    hint,
    undo,
    redo,
    pause,
    resume,
    restart,
    finish,
    mistakeLimitReached,
    hasSavedGame,
    clearSavedGame,
    isDailyDoneToday,
  };
}

export const [GameProvider, useGame] = createContextHook(useGameState);

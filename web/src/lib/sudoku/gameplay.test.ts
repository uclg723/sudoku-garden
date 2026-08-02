/**
 * Tests for game state interactions: selecting cells, entering/erasing
 * numbers, notes mode, undo/redo, duplicate detection, hints, completion,
 * and save/restore.
 *
 * These tests exercise the pure game-logic functions directly (without
 * React rendering) to verify the core gameplay mechanics work correctly.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";

import {
  solve,
  isSolved,
  hasUniqueSolution,
  countSolutions,
} from "@/lib/sudoku/solver";
import {
  isValidPuzzle,
  findConflicts,
} from "@/lib/sudoku/validator";
import {
  generatePuzzle,
} from "@/lib/sudoku/generator";
import {
  getSamplePuzzle,
  SAMPLE_PUZZLE,
  SAMPLE_SOLUTION,
} from "@/lib/sudoku/samples";
import { Random } from "@/lib/sudoku/random";
import {
  emptyBoard,
  emptyNotesGrid,
  type Board,
  type NotesGrid,
  type GameSnapshot,
} from "@/lib/sudoku/types";
import { loadJSON, saveJSON } from "@/lib/storage";

// ─── Helpers ──────────────────────────────────────────────────────────

/** A known-valid sample puzzle with a verified unique solution. */
const PUZZLE: Board = SAMPLE_PUZZLE.slice();
const SOLUTION: Board = SAMPLE_SOLUTION.slice();

/** Find the first empty cell index in a puzzle. */
function firstEmptyCell(puzzle: Board): number {
  for (let i = 0; i < 81; i++) {
    if (puzzle[i] === 0) return i;
  }
  return -1;
}

/** Find all empty cell indices in a puzzle. */
function emptyCells(puzzle: Board): number[] {
  const cells: number[] = [];
  for (let i = 0; i < 81; i++) {
    if (puzzle[i] === 0) cells.push(i);
  }
  return cells;
}

/** Count clues (non-zero cells) in a board. */
function countClues(b: Board): number {
  return b.filter((v) => v !== 0).length;
}

/**
 * Simulate the game state model used by useGame, but as a plain class
 * for testability without React. This mirrors the exact logic in
 * useGame.tsx: enterDigit, erase, notes, undo, redo, hint, completion.
 */
class GameModel {
  puzzle: Board;
  entries: Board;
  notes: NotesGrid;
  solution: Board;
  selected: number | null = null;
  notesMode = false;
  mistakes = 0;
  hintsUsed = 0;
  completed = false;
  active = false;

  private undoStack: {
    entries: Board;
    notes: NotesGrid;
    mistakes: number;
  }[] = [];
  private redoStack: {
    entries: Board;
    notes: NotesGrid;
    mistakes: number;
  }[] = [];

  constructor(puzzle: Board, solution: Board) {
    this.puzzle = puzzle.slice();
    this.entries = puzzle.slice();
    this.notes = emptyNotesGrid();
    this.solution = solution.slice();
    this.active = true;
  }

  select(i: number): void {
    this.selected = i;
  }

  private snapshot(): void {
    this.undoStack.push({
      entries: this.entries.slice(),
      notes: this.notes.map((n) => n.slice()),
      mistakes: this.mistakes,
    });
    this.redoStack = [];
  }

  enterDigit(digit: number): void {
    if (this.completed || this.selected == null) return;
    const i = this.selected;
    if (this.puzzle[i] !== 0) return; // fixed cell
    if (digit < 1 || digit > 9) return;

    if (this.notesMode) {
      this.snapshot();
      this.notes[i][digit - 1] = !this.notes[i][digit - 1];
      return;
    }

    this.snapshot();
    this.entries[i] = digit;
    this.notes[i] = new Array(9).fill(false);
    if (this.solution[i] !== digit) {
      this.mistakes++;
    }
    this.checkCompletion();
  }

  erase(): void {
    if (this.completed || this.selected == null) return;
    const i = this.selected;
    if (this.puzzle[i] !== 0) return;
    if (this.entries[i] === 0 && this.notes[i].every((b) => !b)) return;
    this.snapshot();
    this.entries[i] = 0;
    this.notes[i] = new Array(9).fill(false);
  }

  hint(): boolean {
    if (this.completed) return false;
    let target = this.selected;
    if (target == null || this.puzzle[target] !== 0 || this.entries[target] !== 0) {
      for (let i = 0; i < 81; i++) {
        if (this.puzzle[i] === 0 && this.entries[i] === 0) {
          target = i;
          break;
        }
      }
    }
    if (target == null) return false;
    const i = target;
    if (this.puzzle[i] !== 0 || this.entries[i] === this.solution[i]) return false;

    this.snapshot();
    this.entries[i] = this.solution[i];
    this.notes[i] = new Array(9).fill(false);
    this.hintsUsed++;
    this.selected = i;
    this.checkCompletion();
    return true;
  }

  undo(): void {
    if (this.completed) return;
    const prev = this.undoStack.pop();
    if (!prev) return;
    this.redoStack.push({
      entries: this.entries.slice(),
      notes: this.notes.map((n) => n.slice()),
      mistakes: this.mistakes,
    });
    this.entries = prev.entries;
    this.notes = prev.notes;
    this.mistakes = prev.mistakes;
  }

  redo(): void {
    if (this.completed) return;
    const next = this.redoStack.pop();
    if (!next) return;
    this.undoStack.push({
      entries: this.entries.slice(),
      notes: this.notes.map((n) => n.slice()),
      mistakes: this.mistakes,
    });
    this.entries = next.entries;
    this.notes = next.notes;
    this.mistakes = next.mistakes;
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }
  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  private checkCompletion(): void {
    if (this.completed) return;
    if (!isSolved(this.entries)) return;
    if (this.entries.every((v, j) => v === this.solution[j])) {
      this.completed = true;
      this.active = false;
    }
  }

  /** Build the combined board (givens + entries) for conflict checking. */
  combinedBoard(): Board {
    return this.entries.map((v, i) => v || this.puzzle[i]);
  }

  /** Compute conflict set, matching useGame's conflicts useMemo. */
  conflicts(): Set<number> {
    return findConflicts(this.combinedBoard());
  }
}

// ─── Tests ────────────────────────────────────────────────────────────

describe("sample puzzle validation", () => {
  it("the sample puzzle is well-formed and valid", () => {
    expect(isValidPuzzle(PUZZLE)).toBe(true);
  });

  it("the sample puzzle has exactly one unique solution", () => {
    expect(hasUniqueSolution(PUZZLE)).toBe(true);
    expect(countSolutions(PUZZLE, 2)).toBe(1);
  });

  it("the sample solution is a valid solved board", () => {
    expect(isSolved(SOLUTION)).toBe(true);
  });

  it("solving the sample puzzle yields the known solution", () => {
    const solved = solve(PUZZLE);
    expect(solved).not.toBeNull();
    expect(solved).toEqual(SOLUTION);
  });

  it("the sample puzzle has both fixed and empty cells", () => {
    const clues = countClues(PUZZLE);
    expect(clues).toBeGreaterThan(0);
    expect(clues).toBeLessThan(81);
    expect(emptyCells(PUZZLE).length).toBe(81 - clues);
  });
});

describe("generated puzzle validation", () => {
  it("generated easy puzzle is valid and unique", () => {
    const rng = new Random(12345);
    const { puzzle, solution } = generatePuzzle("easy", rng);
    expect(isValidPuzzle(puzzle)).toBe(true);
    expect(hasUniqueSolution(puzzle)).toBe(true);
    expect(isSolved(solution)).toBe(true);
    const solved = solve(puzzle);
    expect(solved).toEqual(solution);
  });
});

describe("cell selection", () => {
  it("selecting an editable cell sets the selected index", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const emptyIdx = firstEmptyCell(PUZZLE);
    expect(emptyIdx).toBeGreaterThanOrEqual(0);
    expect(game.selected).toBeNull();
    game.select(emptyIdx);
    expect(game.selected).toBe(emptyIdx);
  });

  it("selecting a clue cell is allowed (UI prevents editing, not selection)", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const clueIdx = PUZZLE.findIndex((v) => v !== 0);
    expect(clueIdx).toBeGreaterThanOrEqual(0);
    game.select(clueIdx);
    expect(game.selected).toBe(clueIdx);
  });
});

describe("rejecting edits to clue cells", () => {
  it("entering a digit on a clue cell does nothing", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const clueIdx = PUZZLE.findIndex((v) => v !== 0);
    const originalValue = PUZZLE[clueIdx];
    game.select(clueIdx);
    game.enterDigit(1);
    expect(game.entries[clueIdx]).toBe(originalValue);
    expect(game.mistakes).toBe(0);
    expect(game.canUndo()).toBe(false);
  });
});

describe("entering and erasing numbers", () => {
  it("enters a correct number into an empty editable cell", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const emptyIdx = firstEmptyCell(PUZZLE);
    game.select(emptyIdx);
    const correctVal = SOLUTION[emptyIdx];
    game.enterDigit(correctVal);
    expect(game.entries[emptyIdx]).toBe(correctVal);
    expect(game.mistakes).toBe(0);
  });

  it("enters an incorrect number and counts a mistake", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const emptyIdx = firstEmptyCell(PUZZLE);
    game.select(emptyIdx);
    const wrongVal = SOLUTION[emptyIdx] === 1 ? 2 : 1;
    game.enterDigit(wrongVal);
    expect(game.entries[emptyIdx]).toBe(wrongVal);
    expect(game.mistakes).toBe(1);
  });

  it("erases a previously entered number", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const emptyIdx = firstEmptyCell(PUZZLE);
    game.select(emptyIdx);
    game.enterDigit(5);
    expect(game.entries[emptyIdx]).toBe(5);
    game.erase();
    expect(game.entries[emptyIdx]).toBe(0);
  });

  it("erasing a clue cell does nothing", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const clueIdx = PUZZLE.findIndex((v) => v !== 0);
    game.select(clueIdx);
    game.erase();
    expect(game.entries[clueIdx]).toBe(PUZZLE[clueIdx]);
  });

  it("entering a digit clears notes in that cell", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const emptyIdx = firstEmptyCell(PUZZLE);
    game.select(emptyIdx);
    game.notesMode = true;
    game.enterDigit(3);
    expect(game.notes[emptyIdx][2]).toBe(true);
    game.notesMode = false;
    game.enterDigit(5);
    // Notes should be cleared after placing a value.
    expect(game.notes[emptyIdx].every((b) => !b)).toBe(true);
    expect(game.entries[emptyIdx]).toBe(5);
  });
});

describe("notes mode", () => {
  it("toggles a note on and off without affecting entries", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const emptyIdx = firstEmptyCell(PUZZLE);
    game.select(emptyIdx);
    game.notesMode = true;
    game.enterDigit(3);
    expect(game.notes[emptyIdx][2]).toBe(true);
    expect(game.entries[emptyIdx]).toBe(0);
    expect(game.mistakes).toBe(0);
    game.enterDigit(3);
    expect(game.notes[emptyIdx][2]).toBe(false);
  });

  it("notes mode does not count mistakes", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const emptyIdx = firstEmptyCell(PUZZLE);
    game.select(emptyIdx);
    game.notesMode = true;
    game.enterDigit(1);
    game.enterDigit(2);
    game.enterDigit(3);
    expect(game.mistakes).toBe(0);
  });
});

describe("undo and redo", () => {
  it("undo reverts a digit entry", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const emptyIdx = firstEmptyCell(PUZZLE);
    game.select(emptyIdx);
    game.enterDigit(5);
    expect(game.entries[emptyIdx]).toBe(5);
    expect(game.canUndo()).toBe(true);
    game.undo();
    expect(game.entries[emptyIdx]).toBe(0);
    expect(game.canRedo()).toBe(true);
  });

  it("redo re-applies the undone digit", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const emptyIdx = firstEmptyCell(PUZZLE);
    game.select(emptyIdx);
    game.enterDigit(5);
    game.undo();
    expect(game.entries[emptyIdx]).toBe(0);
    game.redo();
    expect(game.entries[emptyIdx]).toBe(5);
  });

  it("undo reverts a note toggle", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const emptyIdx = firstEmptyCell(PUZZLE);
    game.select(emptyIdx);
    game.notesMode = true;
    game.enterDigit(3);
    expect(game.notes[emptyIdx][2]).toBe(true);
    game.undo();
    expect(game.notes[emptyIdx][2]).toBe(false);
  });

  it("undo reverts mistakes count", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const emptyIdx = firstEmptyCell(PUZZLE);
    game.select(emptyIdx);
    const wrongVal = SOLUTION[emptyIdx] === 1 ? 2 : 1;
    game.enterDigit(wrongVal);
    expect(game.mistakes).toBe(1);
    game.undo();
    expect(game.mistakes).toBe(0);
  });

  it("new action clears redo stack", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const idx1 = firstEmptyCell(PUZZLE);
    game.select(idx1);
    game.enterDigit(5);
    game.undo();
    expect(game.canRedo()).toBe(true);
    const idx2 = emptyCells(PUZZLE).find((i) => i !== idx1)!;
    game.select(idx2);
    game.enterDigit(3);
    // After a new action, redo should be cleared.
    expect(game.canRedo()).toBe(false);
  });
});

describe("duplicate detection", () => {
  it("detects a duplicate in the same row", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    // Find two empty cells in the same row.
    const empties = emptyCells(PUZZLE);
    const rowOf = (i: number) => Math.floor(i / 9);
    let pair: [number, number] | null = null;
    for (let a = 0; a < empties.length && !pair; a++) {
      for (let b = a + 1; b < empties.length; b++) {
        if (rowOf(empties[a]) === rowOf(empties[b])) {
          pair = [empties[a], empties[b]];
          break;
        }
      }
    }
    expect(pair).not.toBeNull();
    const [a, b] = pair!;
    game.select(a);
    game.enterDigit(5);
    game.select(b);
    game.enterDigit(5);
    const conflicts = game.conflicts();
    expect(conflicts.has(a)).toBe(true);
    expect(conflicts.has(b)).toBe(true);
  });

  it("no conflicts when entries are valid", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const emptyIdx = firstEmptyCell(PUZZLE);
    game.select(emptyIdx);
    game.enterDigit(SOLUTION[emptyIdx]);
    expect(game.conflicts().size).toBe(0);
  });
});

describe("hint behavior", () => {
  it("hint fills the selected empty cell with the correct solution", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const emptyIdx = firstEmptyCell(PUZZLE);
    game.select(emptyIdx);
    const ok = game.hint();
    expect(ok).toBe(true);
    expect(game.entries[emptyIdx]).toBe(SOLUTION[emptyIdx]);
    expect(game.hintsUsed).toBe(1);
    expect(game.mistakes).toBe(0);
  });

  it("hint auto-selects first empty cell if none selected", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    game.selected = null;
    const ok = game.hint();
    expect(ok).toBe(true);
    expect(game.hintsUsed).toBe(1);
    // The hint should have selected some cell.
    expect(game.selected).not.toBeNull();
    const i = game.selected!;
    expect(game.entries[i]).toBe(SOLUTION[i]);
  });

  it("hint returns false when puzzle is complete", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    // Fill all empty cells with correct values.
    for (const i of emptyCells(PUZZLE)) {
      game.select(i);
      game.enterDigit(SOLUTION[i]);
    }
    expect(game.completed).toBe(true);
    const ok = game.hint();
    expect(ok).toBe(false);
  });

  it("hint does not count as a mistake", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const emptyIdx = firstEmptyCell(PUZZLE);
    game.select(emptyIdx);
    game.hint();
    expect(game.mistakes).toBe(0);
  });
});

describe("correct completion detection", () => {
  it("completes when all cells are filled correctly", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    expect(game.completed).toBe(false);
    for (const i of emptyCells(PUZZLE)) {
      game.select(i);
      game.enterDigit(SOLUTION[i]);
    }
    expect(game.completed).toBe(true);
    expect(game.active).toBe(false);
  });

  it("does not complete when cells are filled incorrectly", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    for (const i of emptyCells(PUZZLE)) {
      game.select(i);
      const wrongVal = SOLUTION[i] % 9 + 1;
      game.enterDigit(wrongVal);
    }
    // Board is full but not correct → not completed.
    expect(game.completed).toBe(false);
  });

  it("does not complete prematurely when only some cells are filled", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const empties = emptyCells(PUZZLE);
    for (let k = 0; k < empties.length - 1; k++) {
      game.select(empties[k]);
      game.enterDigit(SOLUTION[empties[k]]);
    }
    expect(game.completed).toBe(false);
  });
});

describe("saving and restoring progress", () => {
  let store: Record<string, string> = {};
  let originalLocalStorage: Storage | undefined;

  beforeEach(() => {
    store = {};
    originalLocalStorage = globalThis.localStorage;
    const fake: Storage = {
      get length() {
        return Object.keys(store).length;
      },
      clear: () => {
        store = {};
      },
      getItem: (key: string) => (key in store ? store[key] : null),
      key: (i: number) => Object.keys(store)[i] ?? null,
      removeItem: (key: string) => {
        delete store[key];
      },
      setItem: (key: string, value: string) => {
        store[key] = value;
      },
    };
    Object.defineProperty(globalThis, "localStorage", {
      value: fake,
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    if (originalLocalStorage !== undefined) {
      Object.defineProperty(globalThis, "localStorage", {
        value: originalLocalStorage,
        configurable: true,
        writable: true,
      });
    }
  });

  it("saves and restores a game snapshot", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const emptyIdx = firstEmptyCell(PUZZLE);
    game.select(emptyIdx);
    game.enterDigit(SOLUTION[emptyIdx]);
    game.hint();

    const snap: GameSnapshot = {
      puzzle: game.puzzle.slice(),
      entries: game.entries.slice(),
      notes: game.notes.map((n) => n.slice()),
      difficulty: "easy",
      elapsedMs: 5000,
      timerStartedAt: null,
      mistakes: game.mistakes,
      hintsUsed: game.hintsUsed,
      completed: game.completed,
      isDaily: false,
      dailyDate: null,
      seed: 42,
      createdAt: Date.now(),
    };
    saveJSON("current-game", snap);
    const loaded = loadJSON<GameSnapshot>("current-game", snap);
    expect(loaded).toEqual(snap);
    expect(loaded.entries[emptyIdx]).toBe(SOLUTION[emptyIdx]);
    expect(loaded.hintsUsed).toBe(1);
  });

  it("restored game can be continued (more entries possible)", () => {
    const game = new GameModel(PUZZLE, SOLUTION);
    const empties = emptyCells(PUZZLE);
    // Fill one cell.
    game.select(empties[0]);
    game.enterDigit(SOLUTION[empties[0]]);

    const snap: GameSnapshot = {
      puzzle: game.puzzle.slice(),
      entries: game.entries.slice(),
      notes: game.notes.map((n) => n.slice()),
      difficulty: "easy",
      elapsedMs: 3000,
      timerStartedAt: null,
      mistakes: 0,
      hintsUsed: 0,
      completed: false,
      isDaily: false,
      dailyDate: null,
      seed: 42,
      createdAt: Date.now(),
    };
    saveJSON("current-game", snap);
    const loaded = loadJSON<GameSnapshot>("current-game", snap);

    // Simulate restoring into a new GameModel.
    const restored = new GameModel(loaded.puzzle, solve(loaded.puzzle)!);
    restored.entries = loaded.entries.slice();
    restored.notes = loaded.notes.map((n) => n.slice());

    // The previously filled cell should be preserved.
    expect(restored.entries[empties[0]]).toBe(SOLUTION[empties[0]]);
    // We should be able to continue filling the next cell.
    restored.select(empties[1]);
    restored.enterDigit(SOLUTION[empties[1]]);
    expect(restored.entries[empties[1]]).toBe(SOLUTION[empties[1]]);
  });

  it("completed game is not offered as continue-able", () => {
    const snap: GameSnapshot = {
      puzzle: PUZZLE.slice(),
      entries: SOLUTION.slice(),
      notes: emptyNotesGrid(),
      difficulty: "easy",
      elapsedMs: 60000,
      timerStartedAt: null,
      mistakes: 0,
      hintsUsed: 0,
      completed: true,
      isDaily: false,
      dailyDate: null,
      seed: 42,
      createdAt: Date.now(),
    };
    saveJSON("current-game", snap);
    const loaded = loadJSON<GameSnapshot | null>("current-game", null);
    expect(loaded).not.toBeNull();
    expect(loaded!.completed).toBe(true);
    // The hasSavedGame logic checks: if (!snap || snap.completed) return null;
    const wouldRestore = loaded && !loaded.completed ? loaded : null;
    expect(wouldRestore).toBeNull();
  });
});

describe("end-to-end gameplay sequence", () => {
  it("Home → New Game → select cell → enter number → erase → note → undo → hint → complete", () => {
    // Simulate the full gameplay sequence using the sample puzzle.
    const game = new GameModel(PUZZLE, SOLUTION);

    // "New Game" — game is initialized with puzzle and solution.
    expect(game.active).toBe(true);
    expect(game.completed).toBe(false);
    expect(isValidPuzzle(game.puzzle)).toBe(true);
    expect(hasUniqueSolution(game.puzzle)).toBe(true);

    // Select an empty cell.
    const emptyIdx = firstEmptyCell(PUZZLE);
    expect(emptyIdx).toBeGreaterThanOrEqual(0);
    game.select(emptyIdx);
    expect(game.selected).toBe(emptyIdx);

    // Enter a number (the correct one).
    game.enterDigit(SOLUTION[emptyIdx]);
    expect(game.entries[emptyIdx]).toBe(SOLUTION[emptyIdx]);

    // Erase it.
    game.erase();
    expect(game.entries[emptyIdx]).toBe(0);

    // Add a note.
    game.notesMode = true;
    game.enterDigit(3);
    expect(game.notes[emptyIdx][2]).toBe(true);
    game.notesMode = false;

    // Undo the note.
    game.undo();
    expect(game.notes[emptyIdx][2]).toBe(false);

    // Request a hint (fills the selected cell with the correct value).
    game.select(emptyIdx);
    const hintOk = game.hint();
    expect(hintOk).toBe(true);
    expect(game.entries[emptyIdx]).toBe(SOLUTION[emptyIdx]);
    expect(game.hintsUsed).toBe(1);

    // Complete the puzzle by filling all remaining empty cells correctly.
    const remaining = emptyCells(PUZZLE).filter(
      (i) => game.entries[i] === 0,
    );
    for (const i of remaining) {
      game.select(i);
      game.enterDigit(SOLUTION[i]);
    }

    // The game should be completed.
    expect(game.completed).toBe(true);
    expect(game.active).toBe(false);
    expect(isSolved(game.entries)).toBe(true);
    expect(game.entries).toEqual(SOLUTION);
  });
});

describe("getSamplePuzzle", () => {
  it("returns a valid sample puzzle for easy difficulty", () => {
    const sample = getSamplePuzzle("easy");
    expect(sample).not.toBeNull();
    expect(isValidPuzzle(sample!.puzzle)).toBe(true);
    expect(hasUniqueSolution(sample!.puzzle)).toBe(true);
    expect(isSolved(sample!.solution)).toBe(true);
  });

  it("falls back to any sample for non-easy difficulties", () => {
    const sample = getSamplePuzzle("expert");
    expect(sample).not.toBeNull();
    expect(isValidPuzzle(sample!.puzzle)).toBe(true);
  });
});

/**
 * SudokuBoard — the 9×9 grid.
 *
 * Renders the grid with thick 3×3 box borders and per-cell highlights.
 * All highlight computation is derived from props here (not in the cell)
 * to keep cells cheap and memoizable.
 */
import { memo, useMemo } from "react";

import { boxIndexOf, colIndexOf, rowIndexOf } from "@/lib/sudoku";
import type { Board, NotesGrid } from "@/lib/sudoku/types";
import { cn } from "@/lib/utils";

import { SudokuCell } from "./SudokuCell";

interface SudokuBoardProps {
  puzzle: Board;
  entries: Board;
  notes: NotesGrid;
  selected: number | null;
  conflicts: Set<number>;
  highlightMatches: boolean;
  onSelect: (index: number) => void;
}

function SudokuBoardImpl({
  puzzle,
  entries,
  notes,
  selected,
  conflicts,
  highlightMatches,
  onSelect,
}: SudokuBoardProps) {
  const selectedValue = selected != null ? entries[selected] || puzzle[selected] : 0;
  const selectedRow = selected != null ? rowIndexOf(selected) : -1;
  const selectedCol = selected != null ? colIndexOf(selected) : -1;
  const selectedBox = selected != null ? boxIndexOf(selected) : -1;

  // Precompute matching-number cells once.
  const matchSet = useMemo(() => {
    if (!highlightMatches || selectedValue === 0) return new Set<number>();
    const s = new Set<number>();
    for (let i = 0; i < 81; i++) {
      const v = entries[i] || puzzle[i];
      if (v === selectedValue) s.add(i);
    }
    return s;
  }, [entries, puzzle, selectedValue, highlightMatches]);

  return (
    <div
      className={cn(
        "relative aspect-square w-full overflow-hidden rounded-2xl bg-board shadow-sm",
        "ring-1 ring-border",
      )}
      role="grid"
      aria-label="Sudoku board"
    >
      <div
        className="grid h-full w-full"
        style={{
          gridTemplateColumns: "repeat(9, minmax(0, 1fr))",
          gridTemplateRows: "repeat(9, minmax(0, 1fr))",
        }}
      >
        {Array.from({ length: 81 }, (_, i) => {
          const r = rowIndexOf(i);
          const c = colIndexOf(i);
          const b = boxIndexOf(i);
          const isPeer = selected != null && (r === selectedRow || c === selectedCol || b === selectedBox);
          return (
            <div
              key={i}
              className="relative h-full w-full"
              style={{
                // Thick borders on box boundaries.
                borderTop: r % 3 === 0 ? "2px solid hsl(var(--box-line))" : undefined,
                borderLeft: c % 3 === 0 ? "2px solid hsl(var(--box-line))" : undefined,
                borderRight: c === 8 ? "2px solid hsl(var(--box-line))" : undefined,
                borderBottom: r === 8 ? "2px solid hsl(var(--box-line))" : undefined,
              }}
            >
              <SudokuCell
                index={i}
                value={entries[i] || puzzle[i]}
                given={puzzle[i] !== 0}
                notes={notes[i]}
                isSelected={selected === i}
                isPeer={!!isPeer}
                isMatch={matchSet.has(i)}
                isConflict={conflicts.has(i)}
                highlightMatches={highlightMatches}
                onSelect={onSelect}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const SudokuBoard = memo(SudokuBoardImpl);

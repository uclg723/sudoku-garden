/**
 * SudokuCell — a single cell of the 9×9 board.
 *
 * Pure presentational component: receives all state via props and emits
 * `onSelect`. Visual states: given/entered/empty, notes grid, selected,
 * peer (same row/col/box), matching number, conflict.
 */
import { memo } from "react";

import { cn } from "@/lib/utils";

interface SudokuCellProps {
  index: number;
  value: number;
  given: boolean;
  notes: boolean[];
  isSelected: boolean;
  isPeer: boolean;
  isMatch: boolean;
  isConflict: boolean;
  highlightMatches: boolean;
  onSelect: (index: number) => void;
}

const NOTES_LAYOUT = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
];

function SudokuCellImpl({
  index,
  value,
  given,
  notes,
  isSelected,
  isPeer,
  isMatch,
  isConflict,
  highlightMatches,
  onSelect,
}: SudokuCellProps) {
  const hasNotes = !value && notes.some((b) => b);

  return (
    <button
      type="button"
      onClick={() => onSelect(index)}
      className={cn(
        "no-select relative flex h-full w-full items-center justify-center",
        "bg-board transition-colors duration-100",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
        given && "bg-given-cell",
        !given && value !== 0 && "bg-entered-cell",
        isPeer && !isSelected && "bg-peer",
        highlightMatches && isMatch && !isSelected && "bg-match",
        isSelected && "bg-selected",
        isConflict && "bg-conflict",
      )}
      style={{
        // Borders drawn via box-shadow to avoid sub-pixel gaps.
        boxShadow:
          "inset 0 0 0 0.5px hsl(var(--thin-line))" +
          (isSelected ? ", 0 0 0 2px hsl(var(--ring) / 0.45)" : ""),
      }}
      aria-label={`Cell ${index + 1}${value ? `, ${value}` : ", empty"}${given ? ", fixed" : ""}`}
    >
      {value !== 0 ? (
        <span
          key={value}
          className={cn(
            "animate-pop font-semibold leading-none",
            given ? "text-given" : isConflict ? "text-conflict" : "text-entered",
          )}
          style={{ fontSize: "clamp(1.1rem, 4.6vmin, 1.9rem)" }}
        >
          {value}
        </span>
      ) : hasNotes ? (
        <div className="grid h-full w-full grid-cols-3 grid-rows-3 p-0.5">
          {NOTES_LAYOUT.flat().map((d) => (
            <div
              key={d}
              className="flex items-center justify-center text-note"
              style={{ fontSize: "clamp(0.5rem, 1.9vmin, 0.75rem)" }}
            >
              {notes[d - 1] ? d : ""}
            </div>
          ))}
        </div>
      ) : null}
    </button>
  );
}

export const SudokuCell = memo(SudokuCellImpl);

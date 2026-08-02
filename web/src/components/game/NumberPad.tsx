/**
 * NumberPad — large 1–9 buttons for entering digits.
 *
 * Shows how many of each digit remain to be placed (9 - count on board).
 * Buttons are large and comfortable for older users. Each digit also shows
 * a subtle "complete" state when all 9 are placed.
 */
import { memo } from "react";

import type { Board } from "@/lib/sudoku/types";
import { cn } from "@/lib/utils";

interface NumberPadProps {
  entries: Board;
  puzzle: Board;
  disabled: boolean;
  onDigit: (d: number) => void;
}

function countOnBoard(value: number, entries: Board, puzzle: Board): number {
  let n = 0;
  for (let i = 0; i < 81; i++) {
    const v = entries[i] || puzzle[i];
    if (v === value) n++;
  }
  return n;
}

function NumberPadImpl({ entries, puzzle, disabled, onDigit }: NumberPadProps) {
  return (
    <div
      className="grid w-full grid-cols-5 gap-2 sm:grid-cols-9"
      role="group"
      aria-label="Number pad"
    >
      {Array.from({ length: 9 }, (_, i) => {
        const d = i + 1;
        const placed = countOnBoard(d, entries, puzzle);
        const complete = placed >= 9;
        return (
          <button
            key={d}
            type="button"
            disabled={disabled || complete}
            onClick={() => onDigit(d)}
            className={cn(
              "no-select relative flex aspect-square items-center justify-center rounded-xl",
              "bg-card text-foreground font-semibold transition-all duration-100",
              "ring-1 ring-border hover:bg-accent active:scale-95",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
              "disabled:opacity-40 disabled:active:scale-100",
            )}
            style={{ fontSize: "clamp(1.05rem, 4.4vmin, 1.6rem)" }}
            aria-label={`Enter ${d}`}
          >
            <span className={cn(complete && "text-muted-foreground")}>{d}</span>
            <span
              className={cn(
                "absolute bottom-0.5 right-1 text-[0.6rem] font-normal leading-none",
                complete ? "text-muted-foreground" : "text-muted-foreground/70",
              )}
            >
              {Math.max(0, 9 - placed)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export const NumberPad = memo(NumberPadImpl);

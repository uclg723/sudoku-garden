/**
 * BattleBoard — the 9×9 board for multiplayer battles.
 *
 * Both modes play on one shared board; each player's fills show in their
 * seat colour. Selection and wrong-fill feedback mirror SudokuBoard's styling.
 */
import { memo, useMemo } from "react";

import { boxIndexOf, colIndexOf, rowIndexOf } from "@/lib/sudoku";
import type { BattlePlayer } from "@/lib/battle/types";
import { cn } from "@/lib/utils";

export const PLAYER_COLORS = ["#e11d48", "#0284c7", "#16a34a", "#d97706"] as const;

export function playerColor(players: BattlePlayer[], playerId: string): string {
  const idx = players.findIndex((p) => p.id === playerId);
  return PLAYER_COLORS[idx >= 0 ? idx % PLAYER_COLORS.length : 0];
}

interface BattleBoardProps {
  puzzle: number[];
  /** Shared board: cell -> { d, by }. Both modes since race v2. */
  entries: Record<number, { d: number; by: string }> | null;
  players: BattlePlayer[];
  myId: string;
  selected: number | null;
  wrongCell: number | null;
  onSelect: (index: number) => void;
}

function BattleBoardImpl({
  puzzle,
  entries,
  players,
  myId,
  selected,
  wrongCell,
  onSelect,
}: BattleBoardProps) {
  const selectedRow = selected != null ? rowIndexOf(selected) : -1;
  const selectedCol = selected != null ? colIndexOf(selected) : -1;
  const selectedBox = selected != null ? boxIndexOf(selected) : -1;

  const values = useMemo(() => {
    const out: number[] = Array(81).fill(0);
    for (let i = 0; i < 81; i += 1) out[i] = puzzle[i];
    if (entries) {
      for (const [cell, e] of Object.entries(entries)) {
        out[Number(cell)] = e.d;
      }
    }
    return out;
  }, [puzzle, entries]);

  return (
    <div
      className={cn(
        "relative aspect-square w-full overflow-hidden rounded-2xl bg-board shadow-sm",
        "ring-1 ring-border",
      )}
      role="grid"
      aria-label="Battle board"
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
          const given = puzzle[i] !== 0;
          const value = values[i];
          const owner = entries?.[i]?.by ?? null;
          const ownerColor = owner ? playerColor(players, owner) : null;
          const isMine = owner === myId;
          const isWrong = wrongCell === i;
          return (
            <div
              key={i}
              className="relative h-full w-full"
              style={{
                borderTop: r % 3 === 0 ? "2px solid hsl(var(--box-line))" : undefined,
                borderLeft: c % 3 === 0 ? "2px solid hsl(var(--box-line))" : undefined,
                borderRight: c === 8 ? "2px solid hsl(var(--box-line))" : undefined,
                borderBottom: r === 8 ? "2px solid hsl(var(--box-line))" : undefined,
              }}
            >
              <button
                type="button"
                onClick={() => onSelect(i)}
                className={cn(
                  "no-select flex h-full w-full items-center justify-center bg-board",
                  "transition-colors duration-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                  given && "bg-given-cell",
                  !given && value !== 0 && !ownerColor && "bg-entered-cell",
                  isPeer && !isWrong && "bg-peer",
                  selected === i && "bg-selected",
                  isWrong && "animate-shake bg-conflict",
                )}
                style={{
                  boxShadow:
                    "inset 0 0 0 0.5px hsl(var(--thin-line))" +
                    (selected === i ? ", 0 0 0 2px hsl(var(--ring) / 0.45)" : ""),
                  ...(ownerColor && !given
                    ? { backgroundColor: `${ownerColor}${isMine ? "2E" : "1E"}` }
                    : {}),
                }}
                aria-label={`Cell ${i + 1}${value ? `, ${value}` : ", empty"}`}
              >
                {value !== 0 ? (
                  <span
                    key={value}
                    className={cn("animate-pop font-semibold leading-none", given ? "text-given" : "text-entered")}
                    style={{
                      fontSize: "clamp(1rem, 4.2vmin, 1.8rem)",
                      ...(ownerColor && !given ? { color: ownerColor } : {}),
                    }}
                  >
                    {value}
                  </span>
                ) : null}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const BattleBoard = memo(BattleBoardImpl);

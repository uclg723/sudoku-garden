/**
 * GameHud — top status bar showing timer, mistakes, and pause/resume.
 *
 * Pure presentational. The parent wires state and callbacks.
 */
import { memo } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";

import { formatTime } from "@/lib/stats";
import { cn } from "@/lib/utils";

interface GameHudProps {
  elapsedMs: number;
  mistakes: number;
  maxMistakes: number | null; // null = no limit
  hintsUsed: number;
  paused: boolean;
  completed: boolean;
  showTimer: boolean;
  difficultyLabel: string;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
}

function GameHudImpl({
  elapsedMs,
  mistakes,
  maxMistakes,
  hintsUsed,
  paused,
  completed,
  showTimer,
  difficultyLabel,
  onPause,
  onResume,
  onRestart,
}: GameHudProps) {
  return (
    <div className="flex w-full items-center justify-between gap-2 rounded-xl bg-card px-3 py-2 ring-1 ring-border">
      <div className="flex items-center gap-3 text-sm">
        <span className="font-medium text-foreground/80">{difficultyLabel}</span>
        {showTimer && (
          <span
            className={cn(
              "tabular-nums font-semibold tracking-wide",
              paused && !completed ? "text-muted-foreground" : "text-foreground",
            )}
            aria-label="Elapsed time"
          >
            {formatTime(elapsedMs)}
          </span>
        )}
      </div>

      <div className="flex items-center gap-3 text-sm">
        {maxMistakes != null ? (
          <span
            className={cn(
              "tabular-nums font-medium",
              mistakes >= maxMistakes ? "text-conflict" : "text-muted-foreground",
            )}
            aria-label={`Mistakes ${mistakes} of ${maxMistakes}`}
          >
            {mistakes}
            <span className="mx-0.5 opacity-50">/</span>
            {maxMistakes}
          </span>
        ) : (
          <span className="tabular-nums text-muted-foreground" aria-label={`Mistakes ${mistakes}`}>
            {mistakes} mistakes
          </span>
        )}
        <span className="tabular-nums text-muted-foreground" aria-label={`Hints used ${hintsUsed}`}>
          {hintsUsed} hints
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onRestart}
          disabled={completed}
          className="no-select flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40"
          aria-label="Restart puzzle"
        >
          <RotateCcw size={18} />
        </button>
        {!completed &&
          (paused ? (
            <button
              type="button"
              onClick={onResume}
              className="no-select flex h-9 w-9 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-accent"
              aria-label="Resume"
            >
              <Play size={18} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onPause}
              className="no-select flex h-9 w-9 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-accent"
              aria-label="Pause"
            >
              <Pause size={18} />
            </button>
          ))}
      </div>
    </div>
  );
}

export const GameHud = memo(GameHudImpl);

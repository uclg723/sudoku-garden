/**
 * BattlePlayView — draft, live play and results for one battle.
 *
 * Everything on screen is server state: progress, standings and the draft
 * come from the latest snapshot; fills are sent to the server, which is the
 * only place that knows the solution.
 */
import { useState } from "react";
import { AlertTriangle, Flag, Lightbulb, Trophy } from "lucide-react";

import { ActionButton } from "@/components/ActionButton";
import { Celebration } from "@/components/Celebration";
import { useSettings } from "@/hooks/useSettings";
import { formatTime } from "@/lib/stats";
import type { BattleResultRow, BattleSnapshot } from "@/lib/battle/types";

import { BattleBoard, playerColor } from "./BattleBoard";
import { cn } from "@/lib/utils";

const FREE_BATTLE_HINTS = 3;

interface BattlePlayViewProps {
  snapshot: BattleSnapshot;
  elapsedMs: number;
  draftDeadlineIn: number;
  lastWrong: { cell: number; digit: number; seq: number } | null;
  onPick: (d: number) => void;
  onFill: (cell: number, digit: number) => void;
  onHint: () => void;
}

/** Live standings rows, shared by the play HUD and the results screen. */
function StandingsRows({
  snapshot,
  results,
  elapsedMs,
}: {
  snapshot: BattleSnapshot;
  results?: BattleResultRow[];
  elapsedMs?: number;
}) {
  const { t } = useSettings();
  const rows = results
    ? results.map((r) => ({ id: r.id, name: r.name, progress: r.progress, total: r.total, finishMs: r.finishMs, dnf: r.dnf, hints: r.hints, mistakes: r.mistakes }))
    : snapshot.players
        .slice()
        .sort((a, b) => (a.finishMs !== null && b.finishMs !== null ? a.finishMs - b.finishMs : a.finishMs !== null ? -1 : b.finishMs !== null ? 1 : b.progress - a.progress))
        .map((p) => ({ id: p.id, name: p.name, progress: p.progress, total: p.total, finishMs: p.finishMs, dnf: p.dnf, hints: p.hints, mistakes: p.mistakes }));

  return (
    <div className="flex flex-col gap-1.5">
      {rows.map((row, i) => {
        const color = playerColor(snapshot.players, row.id);
        const isMe = row.id === snapshot.you;
        const pct = row.total > 0 ? Math.round((row.progress / row.total) * 100) : 0;
        return (
          <div
            key={row.id}
            className={cn(
              "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm",
              isMe ? "bg-card ring-1 ring-primary/30" : "bg-card/60",
            )}
          >
            <span className="w-5 text-center text-xs font-bold text-muted-foreground">{i + 1}</span>
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
            <span className="min-w-0 flex-1 truncate font-semibold text-foreground">
              {row.name}
              {isMe && <span className="ml-1 text-xs font-normal text-muted-foreground">({t("lbYou")})</span>}
            </span>
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
              {row.finishMs != null
                ? formatTime(row.finishMs)
                : row.dnf
                  ? t("dnf")
                  : `${row.progress}/${row.total}`}
            </span>
            <div className="h-1.5 w-14 shrink-0 overflow-hidden rounded-full bg-muted sm:w-20">
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
            </div>
            {row.mistakes > 0 && (
              <span className="flex shrink-0 items-center gap-0.5 text-xs text-destructive" title={t("mistakes")}>
                <AlertTriangle size={12} />
                {row.mistakes}
              </span>
            )}
            {results && row.hints > 0 && <span className="shrink-0 text-xs text-muted-foreground">💡{row.hints}</span>}
          </div>
        );
      })}
      {elapsedMs != null && (
        <p className="mt-1 text-right text-xs tabular-nums text-muted-foreground">{t("time")} {formatTime(elapsedMs)}</p>
      )}
    </div>
  );
}

export function BattlePlayView({ snapshot, elapsedMs, draftDeadlineIn, lastWrong, onPick, onFill, onHint }: BattlePlayViewProps) {
  const { t } = useSettings();
  const [selected, setSelected] = useState<number | null>(null);

  // Reset the selection when the phase changes (render-time adjustment,
  // not an effect).
  const [prevPhase, setPrevPhase] = useState(snapshot.phase);
  if (prevPhase !== snapshot.phase) {
    setPrevPhase(snapshot.phase);
    setSelected(null);
  }

  const me = snapshot.players.find((p) => p.id === snapshot.you);
  const garden = snapshot.mode === "garden";
  const puzzle = snapshot.puzzle ?? [];

  // ---------- draft ----------
  if (snapshot.phase === "draft" && snapshot.draft) {
    const { order, idx, taken } = snapshot.draft;
    const myTurn = order[idx] === snapshot.you;
    const currentPicker = snapshot.players.find((p) => p.id === order[idx]);
    const takenDigits = new Set(taken.map((tk) => tk.digit));
    const seconds = Math.ceil(draftDeadlineIn / 1000);

    return (
      <div className="flex w-full flex-col gap-4">
        <div className="rounded-2xl bg-card p-4 text-center ring-1 ring-border">
          <p className="text-sm text-muted-foreground">{t("draftTitle")}</p>
          {myTurn ? (
            <>
              <p className="mt-1 text-2xl font-bold text-primary">{t("draftYourTurn")}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {seconds}s · {t("draftAutoNote")}
              </p>
            </>
          ) : (
            <p className="mt-1 text-lg font-semibold text-foreground">
              {t("draftWaiting")}{" "}
              {currentPicker && (
                <span className="font-bold" style={{ color: playerColor(snapshot.players, currentPicker.id) }}>
                  {currentPicker.name}
                </span>
              )}
            </p>
          )}
          {/* Countdown bar */}
          <div className="mx-auto mt-3 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-200"
              style={{ width: `${Math.min(100, (draftDeadlineIn / 8000) * 100)}%` }}
            />
          </div>
          {taken.length > 0 && (
            <div className="mt-3 flex flex-wrap justify-center gap-1.5 text-xs text-muted-foreground">
              {taken.map((tk, i) => (
                <span key={i} className="rounded-full bg-muted px-2 py-0.5">
                  <span className="font-bold" style={{ color: playerColor(snapshot.players, tk.by) }}>
                    {tk.digit}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>

        {myTurn ? (
          <div className="grid grid-cols-9 gap-1.5 sm:gap-2">
            {Array.from({ length: 9 }, (_, i) => i + 1).map((d) => {
              const isTaken = takenDigits.has(d);
              return (
                <button
                  key={d}
                  type="button"
                  disabled={isTaken}
                  onClick={() => onPick(d)}
                  className={cn(
                    "flex aspect-square items-center justify-center rounded-xl text-xl font-bold transition-all",
                    isTaken
                      ? "bg-muted text-muted-foreground/40 line-through"
                      : "bg-card text-foreground ring-1 ring-border hover:bg-accent active:scale-95",
                  )}
                >
                  {d}
                </button>
              );
            })}
          </div>
        ) : null}
        <p className="text-center text-xs text-muted-foreground">{playersOf(snapshot).join(" · ")}</p>
      </div>
    );
  }

  // ---------- results ----------
  if (snapshot.phase === "finished" && snapshot.results) {
    const myRow = snapshot.results.find((r) => r.id === snapshot.you);
    const iWon = myRow?.rank === 1 && myRow.finishMs != null;
    const winner = snapshot.results.find((r) => r.finishMs != null);
    return (
      <>
        {iWon && <Celebration mode="party" />}
        <div className="relative z-10 flex w-full animate-fade-up flex-col items-center gap-4">
          {iWon ? (
            <div className="animate-celebrate flex flex-col items-center gap-2 text-center">
              <Trophy size={56} className="text-amber-500" strokeWidth={1.6} />
              <p className="text-3xl font-bold text-foreground">{t("youWin")}</p>
            </div>
          ) : (
            <div className="mt-2 flex flex-col items-center gap-1.5 text-center">
              <Flag size={44} className="text-muted-foreground" strokeWidth={1.6} />
              <p className="text-3xl font-bold text-foreground">{t("gameOver")}</p>
              {winner && (
                <p className="text-base font-semibold text-primary">
                  {t(garden ? "winnerFinished" : "winnerMostCells").replace("{name}", winner.name)}
                  {myRow ? ` · #${myRow.rank}` : ""}
                </p>
              )}
            </div>
          )}
          <div className="w-full">
            <StandingsRows snapshot={snapshot} results={snapshot.results} />
          </div>
        </div>
      </>
    );
  }

  // ---------- playing ----------
  if (!me) return null;
  const hintsLeft = FREE_BATTLE_HINTS - me.hints;

  // Finished my own board while the match is still running: celebrate now.
  const iAmDone = me.finishMs != null;

  return (
    <div className="flex w-full flex-col gap-3">
      {iAmDone && <Celebration mode="party" />}
      {/* Live standings */}
      <section aria-label={t("liveRank")} className="relative z-10">
        <StandingsRows snapshot={snapshot} elapsedMs={elapsedMs} />
      </section>
      {iAmDone && (
        <p className="animate-celebrate relative z-10 text-center text-lg font-bold text-primary">
          {t("completedTitle")}
        </p>
      )}

      {/* Board */}
      <div className="relative z-10">
        <BattleBoard
          puzzle={puzzle}
          entries={snapshot.entries ?? null}
          players={snapshot.players}
          myId={snapshot.you}
          selected={selected}
          wrongCell={lastWrong?.cell ?? null}
          onSelect={(i) => {
            // Claimed cells (given or filled by anyone) can't be picked.
            if (puzzle[i] !== 0 || snapshot.entries?.[i]) return;
            setSelected(i);
          }}
        />
      </div>
      {!garden && <p className="text-center text-[11px] text-muted-foreground">{t("oppDigitsNote")}</p>}

      {/* Digit pad */}
      <div className="relative z-10 grid grid-cols-9 gap-1.5 sm:gap-2">
        {Array.from({ length: 9 }, (_, i) => i + 1).map((d) => {
          const remaining = snapshot.myRemaining?.find((r) => r.digit === d);
          const disabled = garden ? remaining != null && remaining.left === 0 : false;
          return (
            <button
              key={d}
              type="button"
              disabled={disabled || selected == null}
              onClick={() => {
                if (selected != null) onFill(selected, d);
                setSelected(null);
              }}
              className={cn(
                "relative flex aspect-square items-center justify-center rounded-xl text-xl font-bold transition-all",
                "bg-card text-foreground ring-1 ring-border hover:bg-accent active:scale-95",
                "disabled:opacity-30 disabled:active:scale-100",
              )}
            >
              {d}
              {garden && remaining && (
                <span className="absolute bottom-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                  {remaining.left > 0 ? `${t("cellsLeft")}${remaining.left}` : ""}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Hint */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {selected == null ? t("selectCellHint") : ""}
        </p>
        <ActionButton
          variant="secondary"
          disabled={hintsLeft <= 0 || selected == null}
          icon={<Lightbulb size={18} />}
          onClick={() => {
            if (selected != null) onHint();
            setSelected(null);
          }}
        >
          {t("hintsLeft")} {hintsLeft}
        </ActionButton>
      </div>
    </div>
  );
}

function playersOf(snapshot: BattleSnapshot): string[] {
  return snapshot.players.map((p) => `${p.name}${p.host ? " ★" : ""}`);
}

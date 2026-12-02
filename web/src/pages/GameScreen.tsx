/**
 * GameScreen — the playable Sudoku board with HUD, toolbar, and number pad.
 *
 * Reads the start "action" from router location.state:
 *   - { action: "continue" }  → restore the saved game
 *   - { action: "daily" }     → start today's daily challenge (easy..medium)
 *   - { action: "new", difficulty, practice } → start a new game
 *
 * Handles mistake-limit game over, completion navigation, and a restart
 * confirm dialog. Pauses on blur (mobile backgrounding) and resumes on focus.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { Check } from "lucide-react";

import { GameHud } from "@/components/game/GameHud";
import { NumberPad } from "@/components/game/NumberPad";
import { SudokuBoard } from "@/components/game/SudokuBoard";
import { Toolbar } from "@/components/game/Toolbar";
import { ActionButton } from "@/components/ActionButton";
import { useGame } from "@/hooks/useGame";
import { useSettings } from "@/hooks/useSettings";
import { useFeedback } from "@/hooks/useFeedback";
import { difficultyLabel } from "@/lib/i18n";

interface NewGameState {
  action: "new";
  difficulty: "easy" | "medium" | "hard" | "expert";
  practice?: boolean;
}
interface ContinueState {
  action: "continue";
}
interface DailyState {
  action: "daily";
}
type GameState = NewGameState | ContinueState | DailyState | null;

export function GameScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  // Router history state always exists; it carries a start action only when
  // the player came from the menu or difficulty screen.
  const state = (location.state.action ? location.state : null) as GameState;

  const {
    settings,
    t,
  } = useSettings();
  const game = useGame();
  const { feedback, unlock } = useFeedback(settings);

  const [loaded, setLoaded] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [mistakeLimitHit, setMistakeLimitHit] = useState(false);
  const lastSelectedRef = useRef<number | null>(null);

  // Start or restore the game on mount.
  useEffect(() => {
    unlock();
    if (!state) {
      navigate({ to: "/", replace: true });
      return;
    }
    if (state.action === "continue") {
      const snap = game.hasSavedGame();
      if (snap) {
        game.restore(snap);
        feedback("start");
      } else {
        navigate({ to: "/", replace: true });
        return;
      }
    } else if (state.action === "daily") {
      // Daily challenge: alternate difficulty by day-of-year for variety.
      const dayOfYear = Math.floor(
        (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000,
      );
      const diff = dayOfYear % 2 === 0 ? "medium" : "hard";
      game.startGame({ difficulty: diff, isDaily: true });
      feedback("start");
    } else {
      game.startGame({ difficulty: state.difficulty, isDaily: false });
      feedback("start");
    }
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pause on tab hide, resume on visible (only when not already paused by user).
  const userPausedRef = useRef(false);
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        if (game.active && !game.completed && !userPausedRef.current) {
          game.pause();
        }
      } else {
        if (game.active && !game.completed && !userPausedRef.current && game.paused) {
          game.resume();
        }
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [game]);

  // Watch for completion → navigate to result.
  useEffect(() => {
    if (loaded && game.completed) {
      feedback("complete");
      const finalMs = game.elapsedMs;
      const finalMistakes = game.mistakes;
      const finalHints = game.hintsUsed;
      const finalDiff = game.difficulty;
      const finalDaily = game.isDaily;
      // Small delay for the celebrate animation to register.
      const id = window.setTimeout(() => {
        navigate({
          to: "/complete",
          state: {
            elapsedMs: finalMs,
            mistakes: finalMistakes,
            hintsUsed: finalHints,
            difficulty: finalDiff,
            isDaily: finalDaily,
          },
        });
      }, 650);
      return () => window.clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.completed, loaded]);

  // Watch for mistake-limit hit.
  useEffect(() => {
    if (!loaded || game.completed) return;
    if (settings.mistakeLimit && game.mistakes >= settings.maxMistakes && !mistakeLimitHit) {
      setMistakeLimitHit(true);
      feedback("invalid");
      game.pause();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.mistakes, loaded, settings.mistakeLimit, settings.maxMistakes]);

  // Selection change → soft feedback.
  const handleSelect = (i: number) => {
    if (game.paused || game.completed) return;
    if (lastSelectedRef.current !== i) {
      feedback("select");
      lastSelectedRef.current = i;
    }
    game.setSelected(i);
  };

  const handleDigit = (d: number) => {
    if (game.notesMode) {
      feedback("note");
    } else {
      // Detect mistake for sound before state updates.
      const i = game.selected;
      if (i != null && game.puzzle[i] === 0) {
        // We can't see the solution here; game hook counts it internally.
        feedback("place");
      } else {
        feedback("place");
      }
    }
    game.enterDigit(d);
  };

  const handleErase = () => {
    feedback("erase");
    if (game.notesMode) {
      // In notes mode, only clear the cell's notes — stay in notes mode.
      game.eraseNotes();
    } else {
      game.erase();
    }
  };

  const handleHint = () => {
    const ok = game.hint();
    if (ok) {
      feedback("hint");
      if (game.notesMode) game.setNotesMode(false);
    }
  };

  const handleUndo = () => {
    if (game.notesMode) game.setNotesMode(false);
    game.undo();
  };
  const handleRedo = () => {
    if (game.notesMode) game.setNotesMode(false);
    game.redo();
  };

  // Click on any blank area → deselect & exit notes mode.
  // Interactive content stops propagation so only blank-area clicks bubble up.
  const handleBackdropClick = () => {
    if (game.paused || game.completed) return;
    if (game.notesMode) game.setNotesMode(false);
    if (game.selected != null) game.setSelected(null);
  };

  // Stop clicks on interactive content from reaching the backdrop handler.
  const stopClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  const handlePauseToggle = () => {
    if (game.paused) {
      userPausedRef.current = false;
      game.resume();
    } else {
      userPausedRef.current = true;
      game.pause();
    }
  };

  const handleRestartRequest = () => setConfirmRestart(true);
  const handleRestartConfirm = () => {
    setConfirmRestart(false);
    setMistakeLimitHit(false);
    game.restart();
    feedback("start");
  };

  const maxMistakes = settings.mistakeLimit && !state?.action?.includes?.("practice")
    ? settings.maxMistakes
    : null;
  // Practice mode disables mistake limit.
  const effectiveMaxMistakes = state?.action === "new" && state.practice ? null : maxMistakes;

  const boardDisabled = game.paused || game.completed || mistakeLimitHit;

  const diffLabel = useMemo(
    () => difficultyLabel(settings.language, game.difficulty),
    [settings.language, game.difficulty],
  );

  if (!loaded) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
      </div>
    );
  }

  return (
    <div
      className="flex min-h-dvh flex-col px-3 py-3 sm:px-5 sm:py-5"
      onClick={handleBackdropClick}
    >
      <div
        className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-3"
        onClick={handleBackdropClick}
      >
        <div onClick={stopClick}>
          <GameHud
            elapsedMs={game.elapsedMs}
            mistakes={game.mistakes}
            maxMistakes={effectiveMaxMistakes}
            hintsUsed={game.hintsUsed}
            paused={game.paused}
            completed={game.completed}
            showTimer={settings.timer}
            difficultyLabel={diffLabel}
            onPause={handlePauseToggle}
            onResume={handlePauseToggle}
            onRestart={handleRestartRequest}
          />
        </div>

        <div className="relative flex-1" onClick={stopClick}>
          <SudokuBoard
            puzzle={game.puzzle}
            entries={game.entries}
            notes={game.notes}
            selected={game.selected}
            conflicts={game.conflicts}
            highlightMatches={settings.highlightMatches}
            onSelect={handleSelect}
          />

          {/* Pause overlay */}
          {game.paused && !game.completed && !mistakeLimitHit && (
            <button
              type="button"
              onClick={handlePauseToggle}
              className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl bg-background/80 backdrop-blur-sm"
              aria-label={t("resume")}
            >
              <span className="text-2xl font-bold text-foreground">⏸</span>
              <span className="text-sm text-muted-foreground">{t("resume")}</span>
            </button>
          )}

          {/* Mistake limit overlay */}
          {mistakeLimitHit && !game.completed && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-2xl bg-background/85 p-6 text-center backdrop-blur-sm">
              <div className="text-5xl">🌷</div>
              <h3 className="text-xl font-bold text-foreground">
                {game.mistakes} {t("mistakes")}
              </h3>
              <p className="text-sm text-muted-foreground">{t("confirmRestartDesc")}</p>
              <div className="flex w-full max-w-xs flex-col gap-2">
                <ActionButton variant="primary" fullWidth onClick={handleRestartConfirm}>
                  {t("restart")}
                </ActionButton>
                <ActionButton variant="ghost" fullWidth onClick={() => navigate({ to: "/" })}>
                  {t("backHome")}
                </ActionButton>
              </div>
            </div>
          )}
        </div>

        <div onClick={stopClick}>
          <Toolbar
            notesMode={game.notesMode}
            canUndo={game.canUndo()}
            canRedo={game.canRedo()}
            disabled={boardDisabled}
            onToggleNotes={() => game.setNotesMode(!game.notesMode)}
            onErase={handleErase}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onHint={handleHint}
          />
        </div>

        <div onClick={stopClick}>
          <NumberPad
            entries={game.entries}
            puzzle={game.puzzle}
            disabled={boardDisabled}
            onDigit={handleDigit}
          />
        </div>

        <div className="flex justify-center pt-1" onClick={stopClick}>
          <button
            type="button"
            onClick={() => navigate({ to: "/" })}
            className="no-select text-xs text-muted-foreground hover:text-foreground"
          >
            ← {t("backHome")}
          </button>
        </div>
      </div>

      {/* Restart confirm dialog */}
      {confirmRestart && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-5 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm animate-celebrate rounded-2xl bg-card p-5 text-center shadow-xl ring-1 ring-border">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Check size={24} />
            </div>
            <h3 className="text-lg font-bold text-foreground">{t("confirmRestart")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t("confirmRestartDesc")}</p>
            <div className="mt-4 flex gap-2">
              <ActionButton variant="secondary" fullWidth onClick={() => setConfirmRestart(false)}>
                {t("cancel")}
              </ActionButton>
              <ActionButton variant="primary" fullWidth onClick={handleRestartConfirm}>
                {t("confirm")}
              </ActionButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

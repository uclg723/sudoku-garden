/**
 * CompletionScreen — shown after a puzzle is solved.
 *
 * Displays a calm celebratory summary: time, mistakes, hints, difficulty,
 * and a subtle "garden" motif. Buttons to play again or go home.
 */
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Flower2, Home, RefreshCw, Sparkles, Sprout } from "lucide-react";

import { ActionButton } from "@/components/ActionButton";
import { Celebration } from "@/components/Celebration";
import { useSettings } from "@/hooks/useSettings";
import { difficultyLabel } from "@/lib/i18n";
import { formatTime } from "@/lib/stats";
import type { Difficulty } from "@/lib/sudoku/types";

interface CompleteState {
  elapsedMs: number;
  mistakes: number;
  hintsUsed: number;
  difficulty: Difficulty;
  isDaily: boolean;
}

/** Finishing at or under this time earns fireworks. */
const FAST_FINISH_MS = 5 * 60 * 1000;

export function CompletionScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, settings } = useSettings();
  // Router history state always exists; it carries a result only when the
  // player arrived here by finishing a puzzle.
  const s = (typeof location.state.elapsedMs === "number" ? location.state : null) as CompleteState | null;

  // Guard against direct navigation.
  useEffect(() => {
    if (!s) navigate({ to: "/", replace: true });
  }, [s, navigate]);

  if (!s) return null;

  const isBest = false; // Could compare to stats; kept simple to avoid spoiling stats read here.
  // Solved within 5 minutes -> fireworks; otherwise the garden blooms.
  const fast = s.elapsedMs <= FAST_FINISH_MS;

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-5 py-8">
      <Celebration mode={fast ? "fireworks" : "bloom"} />
      <div className="relative z-10 w-full max-w-md animate-celebrate text-center">
        <div
          className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20"
          aria-hidden
        >
          <Sprout size={48} strokeWidth={1.8} />
        </div>

        <h1 className="text-2xl font-bold text-foreground">{t("completedTitle")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("completedSubtitle")} {s.isDaily ? `· ${t("dailyTitle")}` : ""}
        </p>

        <div
          className={
            "mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 " +
            (fast
              ? "bg-amber-100 text-amber-800 ring-amber-300/60 dark:bg-amber-400/15 dark:text-amber-200"
              : "bg-pink-100 text-pink-800 ring-pink-300/60 dark:bg-pink-400/15 dark:text-pink-200")
          }
        >
          {fast ? <Sparkles size={14} /> : <Flower2 size={14} />}
          {fast ? t("celebrateFast") : t("celebrateBloom")}
        </div>

        <div className="mt-6 grid grid-cols-3 gap-2.5">
          <Stat label={t("time")} value={formatTime(s.elapsedMs)} />
          <Stat label={t("mistakes")} value={String(s.mistakes)} />
          <Stat label={t("hintsUsed")} value={String(s.hintsUsed)} />
        </div>

        <div className="mt-3 rounded-xl bg-card px-4 py-3 text-sm text-muted-foreground ring-1 ring-border">
          {difficultyLabel(settings.language, s.difficulty)}
        </div>

        {isBest && (
          <p className="mt-3 text-sm font-medium text-primary">{t("bestTime")} ★</p>
        )}

        <div className="mt-8 flex flex-col gap-2.5">
          <ActionButton
            variant="primary"
            fullWidth
            icon={<RefreshCw size={20} />}
            onClick={() => navigate({ to: "/difficulty" })}
          >
            {t("playAgain")}
          </ActionButton>
          <ActionButton
            variant="secondary"
            fullWidth
            icon={<Home size={20} />}
            onClick={() => navigate({ to: "/" })}
          >
            {t("backHome")}
          </ActionButton>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-card px-2 py-3 ring-1 ring-border">
      <div className="text-lg font-bold text-foreground">{value}</div>
      <div className="text-[0.7rem] text-muted-foreground">{label}</div>
    </div>
  );
}

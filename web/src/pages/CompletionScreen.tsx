/**
 * CompletionScreen — shown after a puzzle is solved.
 *
 * Displays a calm celebratory summary: time, mistakes, hints, difficulty,
 * and a subtle "garden" motif. Buttons to play again or go home.
 */
import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { Home, RefreshCw, Sprout } from "lucide-react";

import { ActionButton } from "@/components/ActionButton";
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

export function CompletionScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, settings } = useSettings();
  const s = (location.state ?? null) as CompleteState | null;

  // Guard against direct navigation.
  useEffect(() => {
    if (!s) navigate("/", { replace: true });
  }, [s, navigate]);

  if (!s) return null;

  const isBest = false; // Could compare to stats; kept simple to avoid spoiling stats read here.

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-5 py-8">
      <div className="w-full max-w-md animate-celebrate text-center">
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
            onClick={() => navigate("/difficulty")}
          >
            {t("playAgain")}
          </ActionButton>
          <ActionButton
            variant="secondary"
            fullWidth
            icon={<Home size={20} />}
            onClick={() => navigate("/")}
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

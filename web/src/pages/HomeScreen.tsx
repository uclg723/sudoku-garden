/**
 * HomeScreen — the landing screen with the app logo and main menu.
 *
 * Shows Continue Game (if a saved game exists), New Game, Daily Challenge,
 * Statistics, and Settings. The logo area doubles as a calm hero.
 */
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { CalendarHeart, ChartBar, Play, Settings2, Sprout, Swords } from "lucide-react";

import { ActionButton } from "@/components/ActionButton";
import { useGame } from "@/hooks/useGame";
import { useSettings } from "@/hooks/useSettings";
import { todayDateStr } from "@/lib/sudoku/random";
import { difficultyLabel } from "@/lib/i18n";
import { formatTime } from "@/lib/stats";

export function HomeScreen() {
  const navigate = useNavigate();
  const { t, settings, ready } = useSettings();
  const { hasSavedGame, isDailyDoneToday } = useGame();

  // Saved game, daily status and today's date live in the browser: read them
  // after mount so the server-rendered menu matches the first browser render.
  const [saved, setSaved] = useState<ReturnType<typeof hasSavedGame>>(null);
  const [dailyDone, setDailyDone] = useState(false);
  const [today, setToday] = useState("");
  useEffect(() => {
    setSaved(hasSavedGame());
    setDailyDone(isDailyDoneToday());
    setToday(todayDateStr());
  }, [hasSavedGame, isDailyDoneToday]);

  // First-time tutorial: redirect once, after saved settings have loaded.
  const didTutorialCheck = useRef(false);
  useEffect(() => {
    if (!ready || didTutorialCheck.current) return;
    didTutorialCheck.current = true;
    if (!settings.tutorialSeen) {
      navigate({ to: "/tutorial", replace: true });
    }
  }, [ready, settings.tutorialSeen, navigate]);

  // Don't render the menu while we're about to redirect to the tutorial.
  if (ready && !settings.tutorialSeen) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-5 py-8">
      <div className="w-full max-w-md animate-fade-up">
        {/* Logo / hero */}
        <div className="mb-8 flex flex-col items-center text-center">
          <div
            className="mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary/10 text-primary ring-1 ring-primary/20"
            aria-hidden
          >
            <Sprout size={38} strokeWidth={1.8} />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {t("appName")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("tagline")}</p>
        </div>

        {/* Menu */}
        <div className="flex flex-col gap-2.5">
          {saved && (
            <ActionButton
              variant="primary"
              fullWidth
              icon={<Play size={20} />}
              onClick={() => navigate({ to: "/game", state: { action: "continue" } })}
            >
              <span className="flex w-full items-center justify-between">
                <span>{t("continueGame")}</span>
                <span className="text-xs font-normal opacity-80">
                  {difficultyLabel(settings.language, saved.difficulty)} ·{" "}
                  {formatTime(saved.elapsedMs)}
                </span>
              </span>
            </ActionButton>
          )}

          <ActionButton
            variant={saved ? "secondary" : "primary"}
            fullWidth
            icon={<Play size={20} />}
            onClick={() => navigate({ to: "/difficulty" })}
          >
            {t("newGame")}
          </ActionButton>

          <ActionButton
            variant="secondary"
            fullWidth
            icon={<CalendarHeart size={20} />}
            onClick={() => navigate({ to: "/game", state: { action: "daily" } })}
            disabled={dailyDone}
          >
            <span className="flex w-full items-center justify-between">
              <span>{t("dailyChallenge")}</span>
              <span className="text-xs font-normal opacity-70">
                {dailyDone ? t("dailyDoneToday") : today}
              </span>
            </span>
          </ActionButton>

          <ActionButton
            variant="secondary"
            fullWidth
            icon={<Swords size={20} />}
            onClick={() => navigate({ to: "/battle" })}
          >
            {t("battleTitle")}
          </ActionButton>

          <ActionButton
            variant="secondary"
            fullWidth
            icon={<ChartBar size={20} />}
            onClick={() => navigate({ to: "/statistics" })}
          >
            {t("statistics")}
          </ActionButton>

          <ActionButton
            variant="secondary"
            fullWidth
            icon={<Settings2 size={20} />}
            onClick={() => navigate({ to: "/settings" })}
          >
            {t("settings")}
          </ActionButton>
        </div>

        <p className="mt-8 text-center text-xs text-muted-foreground/70">
          {t("appName")} · {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
}

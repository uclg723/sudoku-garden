/**
 * DifficultyScreen — choose a difficulty and optional practice mode,
 * then start a new game.
 */
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Check, Flower2 } from "lucide-react";

import { ActionButton } from "@/components/ActionButton";
import { useSettings } from "@/hooks/useSettings";
import { DIFFICULTIES } from "@/lib/sudoku/generator";
import type { Difficulty } from "@/lib/sudoku/types";
import { difficultyLabel } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const DIFFICULTY_BLURB: Record<Difficulty, { en: string; "zh-TW": string; "zh-CN": string; ja: string }> = {
  easy: {
    en: "Plenty of clues. A gentle warm-up.",
    "zh-TW": "線索充足，輕鬆暖身。",
    "zh-CN": "线索充足，轻松热身。",
    ja: "ヒント多め。ゆったり始める。",
  },
  medium: {
    en: "A steady, satisfying challenge.",
    "zh-TW": "穩定而滿足的挑戰。",
    "zh-CN": "稳定又满足的挑战。",
    ja: "程よい、満足の難易度。",
  },
  hard: {
    en: "Fewer clues. Sharper thinking.",
    "zh-TW": "線索較少，需要更深思。",
    "zh-CN": "线索较少，需多思考。",
    ja: "ヒント少なめ。じっくり。",
  },
  expert: {
    en: "Minimal clues. For seasoned solvers.",
    "zh-TW": "極少線索，高手專屬。",
    "zh-CN": "极少线索，高手专属。",
    ja: "ヒント最小。上級者向け。",
  },
};

export function DifficultyScreen() {
  const navigate = useNavigate();
  const { t, settings } = useSettings();
  const [selected, setSelected] = useState<Difficulty>("easy");
  const [practice, setPractice] = useState(false);

  const start = () => {
    navigate({
      to: "/game",
      state: { action: "new", difficulty: selected, practice },
    });
  };

  return (
    <div className="flex min-h-dvh flex-col px-5 py-6">
      <div className="mx-auto w-full max-w-md flex-1 animate-fade-up">
        <button
          type="button"
          onClick={() => navigate({ to: "/" })}
          className="no-select mb-4 text-sm text-muted-foreground hover:text-foreground"
        >
          ← {t("backHome")}
        </button>

        <div className="mb-6 flex items-center gap-3">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20"
            aria-hidden
          >
            <Flower2 size={22} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">{t("newGameTitle")}</h2>
            <p className="text-xs text-muted-foreground">{t("difficulty")}</p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {DIFFICULTIES.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setSelected(d)}
              className={cn(
                "no-select flex items-center justify-between rounded-xl px-4 py-3.5 text-left",
                "ring-1 transition-all duration-100 active:scale-[0.99]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                selected === d
                  ? "bg-primary/10 ring-primary/40"
                  : "bg-card ring-border hover:bg-accent",
              )}
              aria-pressed={selected === d}
            >
              <div>
                <div className="font-semibold text-foreground">{difficultyLabel(settings.language, d)}</div>
                <div className="text-xs text-muted-foreground">
                  {DIFFICULTY_BLURB[d][settings.language]}
                </div>
              </div>
              <span
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full transition-colors",
                  selected === d ? "bg-primary text-primary-foreground" : "bg-transparent",
                )}
              >
                {selected === d && <Check size={16} />}
              </span>
            </button>
          ))}
        </div>

        {/* Practice mode toggle */}
        <button
          type="button"
          onClick={() => setPractice((p) => !p)}
          className={cn(
            "no-select mt-4 flex w-full items-center justify-between rounded-xl px-4 py-3.5",
            "ring-1 transition-colors",
            practice ? "bg-primary/10 ring-primary/40" : "bg-card ring-border hover:bg-accent",
          )}
          aria-pressed={practice}
        >
          <div className="text-left">
            <div className="font-semibold text-foreground">{t("practiceMode")}</div>
            <div className="text-xs text-muted-foreground">
              {practice ? t("practiceOn") : t("practiceOff")} · {t("mistakesOff")}
            </div>
          </div>
          <span
            className={cn(
              "relative h-6 w-11 rounded-full transition-colors",
              practice ? "bg-primary" : "bg-muted",
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
                practice ? "left-[1.4rem]" : "left-0.5",
              )}
            />
          </span>
        </button>

        <div className="mt-6">
          <ActionButton variant="primary" fullWidth onClick={start}>
            {t("start")}
          </ActionButton>
        </div>
      </div>
    </div>
  );
}

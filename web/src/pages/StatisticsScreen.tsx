/**
 * StatisticsScreen — local gameplay statistics.
 *
 * Shows aggregate counts, completion rate, per-difficulty best/average time,
 * daily streaks, and hints used. Includes a reset button with confirmation.
 */
import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Award, Flame, TimerReset } from "lucide-react";

import { ActionButton } from "@/components/ActionButton";
import { useSettings } from "@/hooks/useSettings";
import { useStats } from "@/hooks/useStats";
import {
  averageMs,
  completionRate,
  formatTime,
  type DifficultyStat,
  type Stats,
} from "@/lib/stats";
import { DIFFICULTIES } from "@/lib/sudoku/generator";
import { difficultyLabel } from "@/lib/i18n";
import type { Difficulty } from "@/lib/sudoku/types";

export function StatisticsScreen() {
  const navigate = useNavigate();
  const { t, settings } = useSettings();
  const { stats, reset } = useStats();
  const [confirmReset, setConfirmReset] = useState(false);

  const rate = useMemo(() => completionRate(stats), [stats]);

  if (stats.gamesStarted === 0) {
    return (
      <div className="flex min-h-dvh flex-col px-5 py-6">
        <div className="mx-auto w-full max-w-md animate-fade-up">
          <BackButton onClick={() => navigate({ to: "/" })} label={t("backHome")} />
          <h2 className="mb-6 text-xl font-bold">{t("statistics")}</h2>
          <div className="flex flex-col items-center justify-center rounded-2xl bg-card py-16 text-center ring-1 ring-border">
            <div className="mb-3 text-4xl">🌱</div>
            <p className="text-sm text-muted-foreground">{t("noStatsYet")}</p>
            <div className="mt-6">
              <ActionButton variant="primary" onClick={() => navigate({ to: "/difficulty" })}>
                {t("newGame")}
              </ActionButton>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col px-5 py-6">
      <div className="mx-auto w-full max-w-md flex-1 animate-fade-up">
        <BackButton onClick={() => navigate({ to: "/" })} label={t("backHome")} />
        <h2 className="mb-5 text-xl font-bold">{t("statistics")}</h2>

        {/* Summary cards */}
        <div className="mb-4 grid grid-cols-2 gap-2.5">
          <SummaryCard icon={<TimerReset size={18} />} label={t("gamesStarted")} value={String(stats.gamesStarted)} />
          <SummaryCard icon={<Award size={18} />} label={t("gamesCompleted")} value={String(stats.gamesCompleted)} />
          <SummaryCard
            icon={<Flame size={18} />}
            label={t("currentStreak")}
            value={String(stats.dailyCurrentStreak)}
          />
          <SummaryCard
            icon={<Flame size={18} />}
            label={t("longestStreak")}
            value={String(stats.dailyLongestStreak)}
          />
        </div>

        {/* Completion rate */}
        <div className="mb-4 rounded-2xl bg-card p-4 ring-1 ring-border">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{t("completionRate")}</span>
            <span className="text-lg font-bold text-foreground">
              {Math.round(rate * 100)}%
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${Math.round(rate * 100)}%` }}
            />
          </div>
        </div>

        {/* Per-difficulty breakdown */}
        <h3 className="mb-2 text-sm font-semibold text-muted-foreground">{t("difficulty")}</h3>
        <div className="flex flex-col gap-2.5">
          {DIFFICULTIES.map((d) => (
            <DifficultyRow
              key={d}
              label={difficultyLabel(settings.language, d)}
              stat={stats.byDifficulty[d]}
            />
          ))}
        </div>

        {/* Hints + reset */}
        <div className="mt-5 flex items-center justify-between rounded-2xl bg-card p-4 ring-1 ring-border">
          <span className="text-sm text-muted-foreground">{t("hintsUsed")}</span>
          <span className="text-lg font-bold text-foreground">{stats.totalHintsUsed}</span>
        </div>

        <div className="mt-6">
          <ActionButton
            variant="destructive"
            fullWidth
            onClick={() => setConfirmReset(true)}
          >
            {t("resetStats")}
          </ActionButton>
        </div>
      </div>

      {confirmReset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-5 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm animate-celebrate rounded-2xl bg-card p-5 text-center shadow-xl ring-1 ring-border">
            <h3 className="text-lg font-bold text-foreground">{t("resetStats")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t("resetStatsConfirm")}</p>
            <div className="mt-4 flex gap-2">
              <ActionButton variant="secondary" fullWidth onClick={() => setConfirmReset(false)}>
                {t("cancel")}
              </ActionButton>
              <ActionButton
                variant="destructive"
                fullWidth
                onClick={() => {
                  reset();
                  setConfirmReset(false);
                }}
              >
                {t("confirm")}
              </ActionButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function BackButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="no-select mb-4 text-sm text-muted-foreground hover:text-foreground"
    >
      ← {label}
    </button>
  );
}

function SummaryCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-card p-4 ring-1 ring-border">
      <div className="mb-1 flex items-center gap-1.5 text-muted-foreground">
        {icon}
        <span className="text-xs">{label}</span>
      </div>
      <div className="text-2xl font-bold text-foreground">{value}</div>
    </div>
  );
}

function DifficultyRow({ label, stat }: { label: string; stat: DifficultyStat }) {
  const { t } = useSettings();
  const avg = averageMs({ byDifficulty: { easy: stat, medium: stat, hard: stat, expert: stat } } as unknown as Stats, "easy");
  return (
    <div className="flex items-center justify-between rounded-2xl bg-card p-4 ring-1 ring-border">
      <div>
        <div className="font-semibold text-foreground">{label}</div>
        <div className="text-xs text-muted-foreground">
          {stat.completed} {t("of")} {stat.played}
        </div>
      </div>
      <div className="flex gap-4 text-right">
        <div>
          <div className="text-xs text-muted-foreground">{t("bestTime")}</div>
          <div className="font-semibold text-foreground">
            {stat.bestMs != null ? formatTime(stat.bestMs) : "—"}
          </div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">{t("averageTime")}</div>
          <div className="font-semibold text-foreground">
            {avg != null ? formatTime(avg) : "—"}
          </div>
        </div>
      </div>
    </div>
  );
}

// Use Difficulty directly to keep the helper above typed.
export type { Difficulty };

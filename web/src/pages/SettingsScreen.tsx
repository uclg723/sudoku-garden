/**
 * SettingsScreen — theme, language, sound, haptics, timer, mistake limit,
 * highlight matches, and tutorial replay.
 */
import { useNavigate } from "@tanstack/react-router";
import { Check, Globe, Palette, Volume2 } from "lucide-react";

import { ActionButton } from "@/components/ActionButton";
import { useSettings } from "@/hooks/useSettings";
import { LANGUAGES, LANGUAGE_LABELS, type Language } from "@/lib/i18n";
import { THEMES, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const THEME_LABEL_KEYS: Record<Theme, "lightTheme" | "darkTheme" | "calmWarmTheme"> = {
  light: "lightTheme",
  dark: "darkTheme",
  warm: "calmWarmTheme",
};

const THEME_SWATCHES: Record<Theme, string[]> = {
  light: ["#F7F3EC", "#7C9A7C", "#2A3A2A"],
  dark: ["#1B2622", "#5E8A6E", "#E8E0D4"],
  warm: ["#F5EBDD", "#B86B3D", "#3D2A1B"],
};

export function SettingsScreen() {
  const navigate = useNavigate();
  const { t, settings, update, setTheme, setLanguage } = useSettings();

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

        <h2 className="mb-5 text-xl font-bold">{t("settings")}</h2>

        {/* Theme */}
        <Section icon={<Palette size={18} />} title={t("theme")}>
          <div className="flex gap-2.5">
            {THEMES.map((th) => (
              <button
                key={th}
                type="button"
                onClick={() => setTheme(th)}
                className={cn(
                  "no-select flex-1 overflow-hidden rounded-xl ring-1 transition-all active:scale-[0.98]",
                  settings.theme === th ? "ring-2 ring-primary" : "ring-border",
                )}
                aria-pressed={settings.theme === th}
              >
                <div className="flex h-12 items-center gap-1 px-2">
                  {THEME_SWATCHES[th].map((c) => (
                    <span
                      key={c}
                      className="h-7 w-7 rounded-full ring-1 ring-black/10"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <div
                  className={cn(
                    "px-2 py-1.5 text-xs font-medium",
                    settings.theme === th ? "bg-primary/10 text-primary" : "bg-card text-foreground",
                  )}
                >
                  {t(THEME_LABEL_KEYS[th])}
                </div>
              </button>
            ))}
          </div>
        </Section>

        {/* Language */}
        <Section icon={<Globe size={18} />} title={t("language")}>
          <div className="grid grid-cols-2 gap-2">
            {LANGUAGES.map((lng) => (
              <button
                key={lng}
                type="button"
                onClick={() => setLanguage(lng as Language)}
                className={cn(
                  "no-select flex items-center justify-between rounded-xl px-3 py-2.5 text-sm",
                  "ring-1 transition-colors",
                  settings.language === lng
                    ? "bg-primary/10 ring-primary/40 font-medium text-foreground"
                    : "bg-card ring-border hover:bg-accent text-foreground",
                )}
                aria-pressed={settings.language === lng}
              >
                <span>{LANGUAGE_LABELS[lng]}</span>
                {settings.language === lng && <Check size={16} className="text-primary" />}
              </button>
            ))}
          </div>
        </Section>

        {/* Gameplay toggles */}
        <Section icon={<Volume2 size={18} />} title={t("sound")}>
          <ToggleRow
            label={t("sound")}
            value={settings.sound}
            onChange={(v) => update({ sound: v })}
          />
          <ToggleRow
            label={t("haptics")}
            value={settings.haptics}
            onChange={(v) => update({ haptics: v })}
          />
          <ToggleRow
            label={t("timer")}
            value={settings.timer}
            onChange={(v) => update({ timer: v })}
          />
          <ToggleRow
            label={t("mistakeLimit")}
            value={settings.mistakeLimit}
            onChange={(v) => update({ mistakeLimit: v })}
          />
          <ToggleRow
            label={t("highlightMatches")}
            value={settings.highlightMatches}
            onChange={(v) => update({ highlightMatches: v })}
          />
        </Section>

        <div className="mt-6">
          <ActionButton
            variant="secondary"
            fullWidth
            onClick={() => navigate({ to: "/tutorial" })}
          >
            {t("tutorialTitle")}
          </ActionButton>
        </div>
      </div>
    </div>
  );
}

function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-4 rounded-2xl bg-card p-4 ring-1 ring-border">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        {icon}
        <span>{title}</span>
      </div>
      {children}
    </div>
  );
}

function ToggleRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className="no-select flex w-full items-center justify-between py-2.5 text-left"
      aria-pressed={value}
    >
      <span className="text-sm text-foreground">{label}</span>
      <span
        className={cn(
          "relative h-6 w-11 rounded-full transition-colors",
          value ? "bg-primary" : "bg-muted",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
            value ? "left-[1.4rem]" : "left-0.5",
          )}
        />
      </span>
    </button>
  );
}

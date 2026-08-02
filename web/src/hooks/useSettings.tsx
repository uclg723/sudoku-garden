/**
 * Settings context hook — persists user settings to localStorage and
 * exposes them along with the active theme tokens and translation fn.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import createContextHook from "@nkzw/create-context-hook";

import { DEFAULT_SETTINGS, type Settings } from "@/lib/settings";
import { STRINGS, type StringKey, t as translate, type Language } from "@/lib/i18n";
import { THEME_TOKENS, themeToStyle, type Theme, type ThemeTokens } from "@/lib/theme";
import { loadJSON, saveJSON } from "@/lib/storage";

const SETTINGS_KEY = "settings";

function useSettingsState() {
  const [settings, setSettings] = useState<Settings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJSON<Partial<Settings>>(SETTINGS_KEY, {}),
  }));

  useEffect(() => {
    saveJSON(SETTINGS_KEY, settings);
  }, [settings]);

  /** Patch one or more settings fields. */
  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const setTheme = useCallback((theme: Theme) => update({ theme }), [update]);
  const setLanguage = useCallback((language: Language) => update({ language }), [update]);

  /** Translation function bound to the current language. */
  const t = useCallback((key: StringKey) => translate(settings.language, key), [settings.language]);

  /** Tokens for the active theme. */
  const tokens: ThemeTokens = THEME_TOKENS[settings.theme];
  const themeStyle = useMemo(() => themeToStyle(tokens), [tokens]);

  return { settings, update, setTheme, setLanguage, t, tokens, themeStyle };
}

export const [SettingsProvider, useSettings] = createContextHook(useSettingsState);

export { STRINGS };

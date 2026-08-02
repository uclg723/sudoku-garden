/**
 * User settings model.
 */
import type { Language } from "./i18n";
import type { Theme } from "./theme";

export interface Settings {
  theme: Theme;
  language: Language;
  sound: boolean;
  haptics: boolean;
  timer: boolean;
  mistakeLimit: boolean;
  highlightMatches: boolean;
  /** Max mistakes before game over (when mistakeLimit is on). */
  maxMistakes: number;
  /** Whether the first-time tutorial has been seen. */
  tutorialSeen: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: "light",
  language: "en",
  sound: true,
  haptics: true,
  timer: true,
  mistakeLimit: true,
  highlightMatches: true,
  maxMistakes: 3,
  tutorialSeen: false,
};

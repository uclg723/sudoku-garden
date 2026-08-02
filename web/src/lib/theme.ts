/**
 * Theme tokens for Sudoku Garden.
 *
 * Three themes: light, dark, calm warm. Each defines a set of CSS custom
 * properties that the components read via Tailwind's `hsl(var(--*))` colors.
 */
import type { CSSProperties } from "react";

export type Theme = "light" | "dark" | "warm";

export const THEMES: Theme[] = ["light", "dark", "warm"];

/** HSL triplets as "H S% L%" strings (no hsl() wrapper, per Tailwind convention). */
export interface ThemeTokens {
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  popover: string;
  popoverForeground: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  destructive: string;
  destructiveForeground: string;
  border: string;
  input: string;
  ring: string;
  /** Board-specific tokens. */
  given: string; // given/locked digit text color
  givenBg: string; // given cell background
  entered: string; // user-entered digit color
  enteredBg: string;
  selected: string; // selected cell background
  peer: string; // same row/col/box highlight
  match: string; // matching number highlight
  conflict: string; // conflict text color
  conflictBg: string;
  noteText: string;
  boxLine: string; // thick 3x3 box line color
  thinLine: string; // thin cell line color
  boardBg: string;
}

const light: ThemeTokens = {
  background: "40 30% 97%",
  foreground: "150 10% 18%",
  card: "0 0% 100%",
  cardForeground: "150 10% 18%",
  popover: "0 0% 100%",
  popoverForeground: "150 10% 18%",
  primary: "150 22% 38%",
  primaryForeground: "40 30% 98%",
  secondary: "40 24% 92%",
  secondaryForeground: "150 10% 22%",
  muted: "40 20% 93%",
  mutedForeground: "150 8% 42%",
  accent: "150 25% 90%",
  accentForeground: "150 22% 26%",
  destructive: "0 65% 52%",
  destructiveForeground: "40 30% 98%",
  border: "40 18% 86%",
  input: "40 18% 86%",
  ring: "150 22% 38%",
  given: "150 14% 20%",
  givenBg: "40 26% 95%",
  entered: "150 40% 30%",
  enteredBg: "0 0% 100%",
  selected: "150 30% 82%",
  peer: "150 22% 90%",
  match: "150 28% 78%",
  conflict: "0 70% 45%",
  conflictBg: "0 70% 92%",
  noteText: "150 8% 45%",
  boxLine: "150 12% 55%",
  thinLine: "40 18% 88%",
  boardBg: "0 0% 100%",
};

const dark: ThemeTokens = {
  background: "160 18% 9%",
  foreground: "40 20% 92%",
  card: "160 16% 13%",
  cardForeground: "40 20% 92%",
  popover: "160 16% 13%",
  popoverForeground: "40 20% 92%",
  primary: "150 28% 55%",
  primaryForeground: "160 30% 10%",
  secondary: "160 12% 20%",
  secondaryForeground: "40 20% 90%",
  muted: "160 12% 18%",
  mutedForeground: "40 12% 62%",
  accent: "160 14% 22%",
  accentForeground: "40 20% 90%",
  destructive: "0 60% 58%",
  destructiveForeground: "40 30% 96%",
  border: "160 12% 22%",
  input: "160 12% 22%",
  ring: "150 28% 55%",
  given: "40 24% 88%",
  givenBg: "160 14% 16%",
  entered: "150 36% 70%",
  enteredBg: "160 16% 12%",
  selected: "150 30% 26%",
  peer: "160 14% 18%",
  match: "150 26% 32%",
  conflict: "0 70% 65%",
  conflictBg: "0 50% 22%",
  noteText: "40 12% 58%",
  boxLine: "150 18% 42%",
  thinLine: "160 12% 22%",
  boardBg: "160 16% 12%",
};

const warm: ThemeTokens = {
  background: "32 42% 95%",
  foreground: "30 25% 22%",
  card: "36 50% 97%",
  cardForeground: "30 25% 22%",
  popover: "36 50% 97%",
  popoverForeground: "30 25% 22%",
  primary: "25 55% 48%",
  primaryForeground: "36 50% 97%",
  secondary: "32 40% 90%",
  secondaryForeground: "30 25% 24%",
  muted: "32 38% 91%",
  mutedForeground: "30 18% 48%",
  accent: "32 44% 88%",
  accentForeground: "25 55% 38%",
  destructive: "8 70% 52%",
  destructiveForeground: "36 50% 97%",
  border: "32 34% 84%",
  input: "32 34% 84%",
  ring: "25 55% 48%",
  given: "30 30% 26%",
  givenBg: "36 46% 93%",
  entered: "20 60% 42%",
  enteredBg: "36 50% 97%",
  selected: "30 50% 86%",
  peer: "32 42% 90%",
  match: "28 50% 82%",
  conflict: "8 75% 48%",
  conflictBg: "8 60% 90%",
  noteText: "30 18% 50%",
  boxLine: "30 28% 55%",
  thinLine: "32 34% 86%",
  boardBg: "36 50% 97%",
};

export const THEME_TOKENS: Record<Theme, ThemeTokens> = { light, dark, warm };

/** Convert tokens to a CSSProperties object suitable for a root element's style. */
export function themeToStyle(tokens: ThemeTokens): CSSProperties {
  const map: Record<string, string> = {
    "--background": tokens.background,
    "--foreground": tokens.foreground,
    "--card": tokens.card,
    "--card-foreground": tokens.cardForeground,
    "--popover": tokens.popover,
    "--popover-foreground": tokens.popoverForeground,
    "--primary": tokens.primary,
    "--primary-foreground": tokens.primaryForeground,
    "--secondary": tokens.secondary,
    "--secondary-foreground": tokens.secondaryForeground,
    "--muted": tokens.muted,
    "--muted-foreground": tokens.mutedForeground,
    "--accent": tokens.accent,
    "--accent-foreground": tokens.accentForeground,
    "--destructive": tokens.destructive,
    "--destructive-foreground": tokens.destructiveForeground,
    "--border": tokens.border,
    "--input": tokens.input,
    "--ring": tokens.ring,
    "--given": tokens.given,
    "--given-bg": tokens.givenBg,
    "--entered": tokens.entered,
    "--entered-bg": tokens.enteredBg,
    "--selected": tokens.selected,
    "--peer": tokens.peer,
    "--match": tokens.match,
    "--conflict": tokens.conflict,
    "--conflict-bg": tokens.conflictBg,
    "--note-text": tokens.noteText,
    "--box-line": tokens.boxLine,
    "--thin-line": tokens.thinLine,
    "--board-bg": tokens.boardBg,
    "--radius": "0.75rem",
  };
  return map as unknown as CSSProperties;
}

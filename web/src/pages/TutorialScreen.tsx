/**
 * TutorialScreen — a short first-time walkthrough shown on first launch
 * (and replayable from Settings).
 *
 * Five calm steps explaining selection, entry, notes, mistakes/tools, and
 * auto-save. Skippable at any time. Completion marks tutorialSeen=true.
 */
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Eraser, Hand, Lightbulb, Pencil, Save } from "lucide-react";

import { ActionButton } from "@/components/ActionButton";
import { useSettings } from "@/hooks/useSettings";
import { cn } from "@/lib/utils";

interface Step {
  icon: React.ReactNode;
  textKey:
    | "tutorialStep1"
    | "tutorialStep2"
    | "tutorialStep3"
    | "tutorialStep4"
    | "tutorialStep5";
  /** A tiny illustrative board hint. */
  visual: "select" | "enter" | "notes" | "tools" | "save";
}

const STEPS: Step[] = [
  { icon: <Hand size={28} />, textKey: "tutorialStep1", visual: "select" },
  { icon: <Pencil size={28} />, textKey: "tutorialStep2", visual: "enter" },
  { icon: <Pencil size={28} />, textKey: "tutorialStep3", visual: "notes" },
  { icon: <Lightbulb size={28} />, textKey: "tutorialStep4", visual: "tools" },
  { icon: <Save size={28} />, textKey: "tutorialStep5", visual: "save" },
];

export function TutorialScreen() {
  const navigate = useNavigate();
  const { t, update } = useSettings();
  const [step, setStep] = useState(0);

  const finish = () => {
    update({ tutorialSeen: true });
    navigate({ to: "/" });
  };
  const next = () => {
    if (step + 1 >= STEPS.length) finish();
    else setStep((s) => s + 1);
  };
  const skip = finish;

  const current = STEPS[step];

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-5 py-8">
      <div className="w-full max-w-md animate-fade-up text-center">
        {/* Mini board visual */}
        <div className="mb-6 flex justify-center">
          <MiniBoard variant={current.visual} />
        </div>

        <div
          className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20"
          aria-hidden
        >
          {current.icon}
        </div>

        <h1 className="mb-2 text-xl font-bold text-foreground">{t("tutorialTitle")}</h1>
        <p className="mx-auto max-w-xs text-sm leading-relaxed text-muted-foreground">
          {t(current.textKey)}
        </p>

        {/* Progress dots */}
        <div className="my-6 flex justify-center gap-1.5">
          {STEPS.map((_, i) => (
            <span
              key={i}
              className={cn(
                "h-1.5 rounded-full transition-all",
                i === step ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/40",
              )}
            />
          ))}
        </div>

        <div className="flex gap-2.5">
          <ActionButton variant="ghost" fullWidth onClick={skip}>
            {t("skip")}
          </ActionButton>
          <ActionButton variant="primary" fullWidth onClick={next}>
            {step + 1 >= STEPS.length ? t("gotIt") : t("next")}
          </ActionButton>
        </div>
      </div>
    </div>
  );
}

/** A small 3×3 decorative board fragment that hints at the current concept. */
function MiniBoard({ variant }: { variant: Step["visual"] }) {
  // Render a 3×3 snippet with one highlighted cell.
  const highlight = variant === "select" ? 4 : variant === "notes" ? 4 : variant === "tools" ? 4 : variant === "enter" ? 4 : 4;
  return (
    <div className="grid grid-cols-3 gap-0.5 rounded-xl bg-card p-1.5 ring-1 ring-border">
      {Array.from({ length: 9 }, (_, i) => (
        <div
          key={i}
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded text-sm font-semibold",
            i === highlight
              ? "bg-selected text-foreground"
              : i === 1 || i === 3 || i === 5 || i === 7
              ? "bg-peer text-muted-foreground"
              : "bg-board text-muted-foreground",
          )}
        >
          {variant === "enter" && i === highlight ? "5" : ""}
          {variant === "notes" && i === highlight ? (
            <span className="grid grid-cols-2 gap-0.5 text-[0.5rem] text-note">
              <span>1</span>
              <span>3</span>
              <span>7</span>
              <span>9</span>
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

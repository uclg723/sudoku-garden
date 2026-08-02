/**
 * Toolbar — game tool buttons: Notes toggle, Erase, Undo, Redo, Hint.
 *
 * Each button is large, labeled, and accessible. Notes toggle shows an
 * active state when notes mode is on.
 */
import { memo } from "react";
import { Eraser, Lightbulb, Pencil, Redo2, Undo2 } from "lucide-react";

import { cn } from "@/lib/utils";

interface ToolbarProps {
  notesMode: boolean;
  canUndo: boolean;
  canRedo: boolean;
  disabled: boolean;
  onToggleNotes: () => void;
  onErase: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onHint: () => void;
}

interface ToolButtonProps {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

const ToolButton = memo(function ToolButton({
  label,
  icon,
  active,
  disabled,
  onClick,
}: ToolButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "no-select flex flex-1 flex-col items-center justify-center gap-1 rounded-xl py-2.5",
        "bg-card text-foreground transition-all duration-100 ring-1 ring-border",
        "hover:bg-accent active:scale-95",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
        "disabled:opacity-40 disabled:active:scale-100",
        active && "bg-primary text-primary-foreground ring-primary",
      )}
      aria-label={label}
      aria-pressed={active}
    >
      <span className="shrink-0">{icon}</span>
      <span className="text-[0.7rem] font-medium leading-none">{label}</span>
    </button>
  );
});

function ToolbarImpl({
  notesMode,
  canUndo,
  canRedo,
  disabled,
  onToggleNotes,
  onErase,
  onUndo,
  onRedo,
  onHint,
}: ToolbarProps) {
  return (
    <div className="flex w-full gap-2" role="toolbar" aria-label="Game tools">
      <ToolButton
        label="Notes"
        icon={<Pencil size={20} />}
        active={notesMode}
        disabled={disabled}
        onClick={onToggleNotes}
      />
      <ToolButton
        label="Erase"
        icon={<Eraser size={20} />}
        disabled={disabled}
        onClick={onErase}
      />
      <ToolButton
        label="Undo"
        icon={<Undo2 size={20} />}
        disabled={disabled || !canUndo}
        onClick={onUndo}
      />
      <ToolButton
        label="Redo"
        icon={<Redo2 size={20} />}
        disabled={disabled || !canRedo}
        onClick={onRedo}
      />
      <ToolButton
        label="Hint"
        icon={<Lightbulb size={20} />}
        disabled={disabled}
        onClick={onHint}
      />
    </div>
  );
}

export const Toolbar = memo(ToolbarImpl);

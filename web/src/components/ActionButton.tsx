/**
 * ActionButton — a large, comfortable primary/secondary button used across
 * the app's menu and screens. Optimized for older users (big touch target).
 */
import { forwardRef } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "destructive";

interface ActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  icon?: ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<Variant, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.98] shadow-sm",
  secondary:
    "bg-card text-foreground ring-1 ring-border hover:bg-accent active:scale-[0.98]",
  ghost: "bg-transparent text-foreground hover:bg-accent active:scale-[0.98]",
  destructive:
    "bg-destructive text-destructive-foreground hover:bg-destructive/90 active:scale-[0.98]",
};

export const ActionButton = forwardRef<HTMLButtonElement, ActionButtonProps>(
  function ActionButton(
    { variant = "primary", icon, fullWidth, className, children, ...rest },
    ref,
  ) {
    return (
      <button
        ref={ref}
        className={cn(
          "no-select inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3.5",
          "text-base font-semibold transition-all duration-100",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
          "disabled:opacity-40 disabled:active:scale-100",
          variantClasses[variant],
          fullWidth && "w-full",
          className,
        )}
        {...rest}
      >
        {icon && <span className="shrink-0">{icon}</span>}
        <span>{children}</span>
      </button>
    );
  },
);

import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "outline" | "gold" | "danger";
type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-accent-cyan text-bg-primary font-semibold hover:bg-accent-cyan/90 shadow-glowCyan border border-accent-cyan/50",
  secondary:
    "bg-bg-elevated text-text-primary hover:bg-bg-elevated/80 border border-border-subtle",
  outline:
    "bg-transparent text-text-primary hover:bg-bg-elevated border border-border-subtle hover:border-accent-cyan/40",
  ghost:
    "bg-transparent text-text-secondary hover:bg-bg-elevated hover:text-text-primary border border-transparent",
  gold:
    "bg-accent-gold/15 text-accent-gold hover:bg-accent-gold/25 border border-accent-gold/40 font-medium",
  danger:
    "bg-status-danger/15 text-status-danger hover:bg-status-danger/25 border border-status-danger/40",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
  md: "h-9 px-3.5 text-sm rounded-lg gap-2",
  lg: "h-10 px-4 text-sm rounded-lg gap-2",
  icon: "h-9 w-9 rounded-lg justify-center",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "secondary", size = "md", type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...props}
    />
  )
);
Button.displayName = "Button";

import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { HTMLAttributes } from "react";

const surfaceVariants = cva(
  "rounded-2xl border bg-card/80 text-card-foreground shadow-[var(--shadow-soft)] backdrop-blur-sm",
  {
    variants: {
      intent: {
        neutral: "",
        primary:
          "border-primary/40 bg-gradient-to-br from-background/80 via-card/90 to-primary/10 shadow-[var(--shadow-strong)]",
        accent:
          "border-accent/40 bg-gradient-to-br from-background/80 via-card/90 to-accent/10 shadow-[var(--shadow-strong)]",
        outline:
          "border-border/70 bg-background/60 shadow-none hover:border-primary/60 transition-colors",
      },
      padding: {
        none: "p-0",
        sm: "p-3",
        md: "p-4",
        lg: "p-6",
      },
      interactive: {
        false: "",
        true: "transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-strong)]",
      },
    },
    defaultVariants: {
      intent: "neutral",
      padding: "md",
      interactive: false,
    },
  }
);

export interface SurfaceProps extends HTMLAttributes<HTMLDivElement> {
  intent?: "neutral" | "primary" | "accent" | "outline";
  padding?: "none" | "sm" | "md" | "lg";
  interactive?: boolean;
}

export const Surface = ({
  intent,
  padding,
  interactive,
  className,
  ...props
}: SurfaceProps) => {
  return <div className={cn(surfaceVariants({ intent, padding, interactive }), className)} {...props} />;
};

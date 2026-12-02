import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary-emerald)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--primary-emerald)] text-white hover:bg-[var(--primary-emerald-hover)] dark:text-[#041D14] dark:font-semibold",
        secondary:
          "bg-[var(--mint-surface)] text-[var(--primary-emerald-dark)] border border-[var(--mint-border)] hover:opacity-90 dark:text-emerald-200",
        outline:
          "border border-[var(--border-subtle)] bg-[var(--card-surface)] text-[var(--text-primary)] hover:bg-[var(--mint-surface)]",
        ghost:
          "text-[var(--text-secondary)] hover:bg-[var(--mint-surface)] hover:text-[var(--text-primary)]",
        destructive:
          "bg-red-600 text-white hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500",
      },
      size: {
        default: "min-h-[44px] px-4 py-2",
        sm: "min-h-[38px] px-3 py-1.5 text-xs",
        lg: "min-h-[48px] px-6 py-2.5 text-base",
        icon: "h-[44px] w-[44px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";

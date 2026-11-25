import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const inputVariants = cva(
  "flex w-full text-base file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "h-11 rounded-xl border-2 border-input bg-background px-4 py-3 transition-all duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0 focus-visible:border-ring",
        // Redesign (Claude-like): filled field that turns plain with a light hairline on focus.
        // Only colors animate: transition-all would also animate the outline and flash it dark.
        // text-base (16px) is the minimum that stops iOS Safari from zooming on focus
        soft:
          "h-10 rounded-[10px] border border-transparent bg-muted px-3.5 py-2 text-base outline-none transition-colors duration-150 dark:bg-white/[0.06] hover:border-border focus:border-border focus:bg-background dark:focus:border-white/15 dark:focus:bg-transparent",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface InputProps
  extends React.ComponentProps<"input">,
    VariantProps<typeof inputVariants> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, variant, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(inputVariants({ variant }), className)}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input, inputVariants }

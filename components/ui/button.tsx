  import * as React from "react"
  import { Slot } from "@radix-ui/react-slot"
  import { cva, type VariantProps } from "class-variance-authority"

  import { cn } from "@/lib/utils"

  const buttonVariants = cva(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 active:scale-[0.98]",
    {
      variants: {
        variant: {
          default:
            "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 hover:shadow-md",
          destructive:
            "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90 hover:shadow-md",
          outline:
            "border-2 border-border bg-background hover:bg-accent hover:text-accent-foreground hover:border-foreground/20",
          secondary:
            "bg-secondary text-secondary-foreground hover:bg-secondary/80",
          ghost: "bg-accent/50 hover:bg-accent/50 hover:text-accent-foreground",
          link: "text-primary underline-offset-4 hover:underline",
          // Redesign (Claude-like): flat brand fill, no shadow, no press scale
          flat: "bg-primary text-primary-foreground font-medium hover:bg-primary/90 active:scale-100",
          // Redesign: pale brand tint, e.g. a primary action whose form isn't filled in yet
          "flat-muted": "bg-primary/15 text-primary font-medium hover:bg-primary/20 active:scale-100",
          // Redesign: flat destructive action (delete confirmations)
          "flat-destructive": "bg-destructive text-destructive-foreground font-medium hover:bg-destructive/90 active:scale-100",
          // Redesign: neutral gray chip for secondary controls (back link, language switch)
          soft: "bg-muted text-foreground/80 font-medium hover:bg-accent hover:text-foreground active:scale-100 focus-visible:ring-foreground/10 focus-visible:ring-offset-0 dark:bg-white/[0.06] dark:hover:bg-white/10",
        },
        size: {
          default: "h-11 px-6 py-2",
          sm: "h-9 rounded-lg px-4 text-xs",
          lg: "h-12 rounded-xl px-8 text-base",
          icon: "h-11 w-11",
          // Redesign: same height/radius as the soft input
          field: "h-10 rounded-[10px] px-4 text-[15px]",
          chip: "h-8 rounded-lg px-2.5 text-[13px] [&_svg]:size-3.5",
          // Redesign: larger call-to-action on marketing pages
          "field-lg": "h-11 rounded-[10px] px-6 text-[15px]",
        },
      },
      defaultVariants: {
        variant: "default",
        size: "default",
      },
    }
  )

  export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement>,
      VariantProps<typeof buttonVariants> {
    asChild?: boolean
  }

  const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant, size, asChild = false, ...props }, ref) => {
      const Comp = asChild ? Slot : "button"
      return (
        <Comp
          className={cn(buttonVariants({ variant, size, className }))}
          ref={ref}
          {...props}
        />
      )
    }
  )
  Button.displayName = "Button"

  export { Button, buttonVariants }

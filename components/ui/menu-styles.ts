// Shared look for every floating menu (Select, Popover/Command, custom "⋯" menus).
// Redesign (Claude-like): soft rounded surface, hairline border, rounded items, muted icons.

export const menuSurfaceClass =
  "rounded-xl border border-border/70 bg-popover text-popover-foreground shadow-[0_10px_30px_-8px_rgba(0,0,0,0.18),0_2px_6px_-2px_rgba(0,0,0,0.06)] dark:border-white/10 dark:bg-[hsl(0_0%_15%)] dark:shadow-[0_10px_30px_-8px_rgba(0,0,0,0.7)]"

export const menuPaddingClass = "p-1.5"

export const menuItemClass =
  "relative flex w-full cursor-default select-none items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm text-foreground outline-none transition-colors hover:bg-accent focus-visible:bg-accent data-[highlighted]:bg-accent data-[selected=true]:bg-accent disabled:pointer-events-none disabled:opacity-50 data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground"

export const menuItemDestructiveClass =
  "text-destructive hover:bg-destructive/10 focus-visible:bg-destructive/10 data-[highlighted]:bg-destructive/10 [&_svg]:text-destructive"

export const menuSeparatorClass = "-mx-0.5 my-1.5 h-px bg-border/80"

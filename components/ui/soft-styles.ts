// Redesign (Claude-like) building blocks shared by soft inputs, textareas, comboboxes and dialogs.

// Filled field: gray fill, hairline border on hover/focus, no colored rings.
// Only colors animate — transition-all would also animate the outline and flash it dark.
// Keep text at 16px (text-base): smaller sizes make iOS Safari zoom on focus.
export const softFieldClass =
  'rounded-[10px] border border-transparent bg-muted text-base outline-none transition-colors duration-150 hover:border-border focus:border-border focus:bg-background focus-visible:ring-0 focus-visible:ring-offset-0 dark:bg-white/[0.06] dark:focus:border-white/15 dark:focus:bg-transparent';

// Field caption in forms (quiet, small)
export const softLabelClass = 'text-[13px] font-medium text-muted-foreground';

// Dialog pieces: rounded card, serif title, borderless sticky header/footer
// On phones the card keeps a small inset from the screen edges instead of touching them
export const softDialogContentClass =
  'w-[calc(100%-1.5rem)] rounded-2xl border-border/70 sm:w-full sm:max-w-[460px] sm:rounded-2xl';
export const softDialogHeaderClass = 'border-0 pb-2 pr-10 text-left sm:text-left';
export const softDialogTitleClass = 'font-serif text-[22px] font-normal leading-tight tracking-tight';
export const softDialogDescriptionClass = 'text-[15px] leading-relaxed';
export const softDialogFooterClass = 'border-0 pt-4';

// Confirmation (AlertDialog): compact card, serif title, equal-width buttons
export const softAlertContentClass =
  'w-[calc(100%-1.5rem)] max-w-[400px] gap-5 rounded-2xl border-border/70 p-6 sm:rounded-2xl';
export const softAlertTitleClass = 'font-serif text-xl font-normal leading-tight tracking-tight';
export const softAlertFooterClass = 'flex-row gap-2 sm:space-x-0 [&>*]:mt-0 [&>*]:flex-1';
// AlertDialogCancel starts from the outline button: drop its border for the soft look
export const softAlertCancelExtraClass = 'border-0';

// Grouped settings list (rows separated by hairlines) and its checkbox
export const softGroupClass =
  'divide-y divide-border/70 overflow-hidden rounded-xl bg-muted/60 dark:divide-white/10 dark:bg-white/[0.04]';
export const softCheckboxClass =
  'mt-0.5 h-[18px] w-[18px] rounded-[5px] border-foreground/25 data-[state=checked]:border-primary [&_svg]:h-3.5 [&_svg]:w-3.5';

// Empty / "nothing found" states: calm gray panel with a serif title
export const softEmptyPanelClass =
  'flex flex-col items-center rounded-2xl bg-muted/60 px-6 py-14 text-center dark:bg-white/[0.04]';
export const softEmptyIconClass = 'mb-4 h-7 w-7 text-muted-foreground/70';
export const softEmptyTitleClass = 'font-serif text-xl font-normal';
export const softEmptyTextClass = 'mt-1.5 max-w-sm text-[15px] leading-relaxed text-muted-foreground';
// Secondary button placed on the gray panel: white so it doesn't blend in
export const softEmptyPanelButtonClass = 'mt-6 gap-2 bg-background hover:bg-background/70 dark:bg-white/[0.08] dark:hover:bg-white/[0.12]';

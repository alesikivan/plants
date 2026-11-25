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

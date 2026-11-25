// Shared classes for the redesigned (Claude-like) auth pages

export const authLinkClass =
  'text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground transition-colors';

// Display heading: serif, regular weight (Claude-like)
export const authTitleClass = 'font-serif text-[26px] font-normal leading-tight tracking-tight';

// Soft inline notice (blocked account, unverified email): flat tint, no border, icon in text color
export const authNoticeClass = 'rounded-[10px] border-0 px-3.5 py-3 [&>svg]:text-current';

// Thin line icon shown instead of the logo on status screens (sent, success, broken link)
export const authIconClass = 'mx-auto h-9 w-9';

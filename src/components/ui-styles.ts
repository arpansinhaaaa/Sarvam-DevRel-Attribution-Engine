export const panelClass =
  "min-w-0 rounded-panel border border-border bg-surface shadow-panel";

export const buttonBase =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control px-3.5 text-sm font-semibold transition-[background-color,border-color,color,filter,transform,opacity] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus active:scale-[0.98] disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-subtle disabled:text-ink-muted";

export const buttonPrimary = `${buttonBase} bg-brand text-brand-contrast enabled:hover:bg-brand-hover`;

export const buttonSecondary = `${buttonBase} border border-border-strong bg-surface text-ink enabled:hover:bg-page`;

export const buttonGhost = `${buttonBase} text-ink-muted enabled:hover:bg-surface-subtle enabled:hover:text-ink`;

export const buttonText =
  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control px-2 text-sm font-semibold text-indigo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:text-ink-muted enabled:hover:underline";

export const buttonOnBrand =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control border border-surface bg-surface px-3.5 text-sm font-semibold text-banner-button-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-brand enabled:hover:underline";

export const fieldClass =
  "block min-h-11 w-full min-w-0 rounded-control border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:bg-surface-subtle disabled:text-ink-muted";

export const labelClass = "block text-sm font-semibold text-ink";

export const mutedClass = "text-sm leading-relaxed text-ink-muted";

export const tableClass = "w-full min-w-[640px] text-left text-sm";

export const tableHeadClass = "border-y border-line bg-page text-muted";

export const tableRowClass = "hover:bg-page";

export const tableCellClass = "px-4 py-3";

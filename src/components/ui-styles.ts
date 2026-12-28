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

const selectChevron =
  "bg-[url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2216%22%20height%3D%2216%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%235b6472%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22m6%209%206%206%206-6%22%2F%3E%3C%2Fsvg%3E)] bg-[length:16px_16px] bg-[position:right_14px_center] bg-no-repeat";

/** Shared full-size select style. Native behaviour and accessibility stay intact. */
export const selectClass = `block min-h-11 w-full min-w-0 appearance-none cursor-pointer rounded-control border border-border bg-surface py-2 pl-3 pr-10 text-sm text-ink transition-colors hover:border-brand/40 hover:bg-page focus:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted ${selectChevron}`;

/** Compact select for dense controls such as the language switcher. */
export const selectCompactClass = `min-h-11 appearance-none cursor-pointer rounded-control border border-border bg-surface py-2 pl-2.5 pr-9 text-xs text-ink transition-colors hover:border-brand/40 hover:bg-page focus:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted ${selectChevron}`;

export const labelClass = "block text-sm font-semibold text-ink";

export const mutedClass = "text-sm leading-relaxed text-ink-muted";

export const tableClass = "w-full min-w-[640px] text-left text-sm";

export const tableHeadClass = "border-y border-line bg-page text-muted";

export const tableRowClass = "hover:bg-page";

export const tableCellClass = "px-4 py-3";

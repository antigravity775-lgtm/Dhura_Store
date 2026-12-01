/**
 * Shared class tokens for the product details page ("warm bone & ink").
 * Colors lean on the runtime site theme (gold-*, site-*) so admin theme edits still flow through.
 */
export const INK_BUTTON =
  'bg-stone-900 text-white hover:bg-stone-800 active:bg-stone-950 dark:bg-gold-300 dark:text-stone-950 dark:hover:bg-gold-200';

export const FOCUS_RING =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-700 focus-visible:ring-offset-2 focus-visible:ring-offset-site-bg dark:focus-visible:ring-gold-300 dark:focus-visible:ring-offset-site-bg-dark';

export const ACCENT_TEXT = 'text-gold-800 dark:text-gold-300';
export const MUTED_TEXT = 'text-stone-500 dark:text-stone-400';
export const HAIRLINE = 'border-stone-200 dark:border-stone-800';

/** Soft warm stage behind product photos. Images use multiply so white backdrops melt away. */
export const STAGE_BG = 'bg-[#f3efe7]';

export const ICON_BUTTON =
  `flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-stone-800 shadow-[0_1px_8px_rgba(30,20,10,0.14)] backdrop-blur transition active:scale-95 motion-reduce:transition-none ${FOCUS_RING}`;

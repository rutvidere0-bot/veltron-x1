export const prefersReducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Drives CSS-only state (nav, hero text, scroll hint) without React re-renders. */
export type Stage = 'loading' | 'intro' | 'scrolling' | 'hero';
export const setStage = (s: Stage) => { document.documentElement.dataset.stage = s; };

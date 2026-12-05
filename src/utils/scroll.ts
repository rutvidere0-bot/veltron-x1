/** Scroll to the moment the hero is fully revealed (end of the pinned entrance). */
export function scrollToHero(smooth = true) {
  const el = document.getElementById('overview');
  if (!el) return;
  const top = el.offsetTop + el.offsetHeight - window.innerHeight;
  window.scrollTo({ top: Math.max(0, top), behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
}

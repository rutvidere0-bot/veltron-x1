import { useEffect, useState } from 'react';
import { scrollToHero } from '../../utils/scroll';
import { NAV } from '../../content/site';

/** Scroll to a section (Overview = the end of the pinned entrance). Honors reduced motion. */
function go(id: string) {
  if (id === 'overview') { scrollToHero(); return; }
  const el = document.getElementById(id);
  el?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  history.replaceState(null, '', `#${id}`);
}

export function Navigation() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('overview');
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Frosted bar once past the pinned entrance; highlight the section in view.
  useEffect(() => {
    // Sections in page order; the aerodynamics block belongs to the Engineering item.
    const ids = ['performance', 'engineering', 'aerodynamics', 'interior', 'technology', 'specifications', 'about', 'enquire'];
    const onScroll = () => {
      const ent = document.getElementById('overview');
      const past = ent ? window.scrollY > ent.offsetTop + ent.offsetHeight - window.innerHeight * 1.4 : false;
      setSolid(past);
      let cur = 'overview';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) cur = id === 'aerodynamics' ? 'engineering' : id;
      }
      setActive(cur);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className="site-nav" data-open={open || undefined} data-solid={solid || undefined}>
      <a className="brand" href="#overview" onClick={(e) => { e.preventDefault(); setOpen(false); go('overview'); }} aria-label="VELTRON X1, back to overview">
        <img src={`${import.meta.env.BASE_URL}assets/brand/veltron-emblem.png`} alt="" width="40" height="40" />
        <span>VELTRON</span>
      </a>
      <button className="menu-btn" type="button" aria-expanded={open} aria-controls="primary-nav" onClick={() => setOpen((o) => !o)}>
        <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
        <i /><i />
      </button>
      <nav id="primary-nav" aria-label="Primary">
        <ul>
          {NAV.map((it) => (
            <li key={it.id}>
              <a href={`#${it.id}`} aria-current={active === it.id ? 'true' : undefined} onClick={(e) => { e.preventDefault(); setOpen(false); go(it.id); }}>{it.label}</a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

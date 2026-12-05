import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { COMPONENTS } from '../../data/components';
import { RadialGlowButton } from '../RadialGlowButton/RadialGlowButton';

interface Props { selected: string | null; onClose: () => void }

/**
 * Liquid Glass information panel. Right-hand drawer on wide/landscape screens,
 * bottom sheet on portrait phones and tablets. Fixed-position, so opening it never scrolls the page.
 */
export function InfoPanel({ selected, onClose }: Props) {
  const ref = useRef<HTMLElement>(null);
  const last = useRef(selected);
  if (selected) last.current = selected; // keep the content while the panel slides out
  const info = last.current ? COMPONENTS[last.current] : null;
  const open = selected !== null;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.inert = !open;
    if (!open) return;
    el.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return createPortal(
    <aside
      ref={ref}
      className="info-panel glass"
      data-open={open || undefined}
      role="dialog"
      aria-label={info ? `${info.name} details` : 'Component details'}
      aria-hidden={!open}
      tabIndex={-1}
    >
      <div className="info-grab" aria-hidden="true" />
      <button className="info-close" type="button" onClick={onClose} aria-label="Close details">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      {info && (
        <div className="info-body">
          <p className="info-eyebrow">{info.category}</p>
          <h2 className="info-title">{info.name}</h2>
          {info.groups.map((g, gi) => (
            <div className="info-group" key={g.title ?? gi}>
              {g.title && <h3 className="info-group-title">{g.title}</h3>}
              <ul className="info-points">{g.items.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          ))}
          <div className="info-actions-slot">
            <RadialGlowButton href="#enquire" onClick={(e) => { e.preventDefault(); onClose(); document.getElementById('enquire')?.scrollIntoView({ behavior: 'smooth' }); }}>Enquire to Purchase</RadialGlowButton>
          </div>
        </div>
      )}
    </aside>,
    document.body,
  );
}

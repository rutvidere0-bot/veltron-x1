import { useRef, useState, type KeyboardEvent } from 'react';
import { Section } from './Section';
import { MODES, TECH } from '../../content/specs';

export function Technology() {
  const [mode, setMode] = useState(MODES[1].id);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const n = (i + (e.key === 'ArrowRight' ? 1 : MODES.length - 1)) % MODES.length;
    setMode(MODES[n].id); refs.current[n]?.focus();
  };
  const cur = MODES.find((m) => m.id === mode) ?? MODES[0];
  return (
    <Section id="technology" eyebrow="Advanced technology" title={TECH.title} intro={TECH.intro}>
      <div className="modes reveal">
        <div role="tablist" aria-label="Driving modes" className="mode-tabs">
          {MODES.map((m, i) => (
            <button key={m.id} ref={(el) => { refs.current[i] = el; }} role="tab" id={`tab-${m.id}`} type="button" aria-selected={mode === m.id} aria-controls="mode-panel" tabIndex={mode === m.id ? 0 : -1} onClick={() => setMode(m.id)} onKeyDown={(e) => onKey(e, i)}>{m.name}</button>
          ))}
        </div>
        <div id="mode-panel" role="tabpanel" aria-labelledby={`tab-${cur.id}`} className="mode-panel"><h3>{cur.name}</h3><p>{cur.text}</p></div>
      </div>
      <ul className="ticks ticks-2 reveal" aria-label="Technology features">{TECH.features.map((f) => <li key={f}>{f}</li>)}</ul>
    </Section>
  );
}

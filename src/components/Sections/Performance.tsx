import { useEffect, useRef, useState } from 'react';
import { Section, Photo } from './Section';
import { PERFORMANCE, STATS, DRAFT_NOTE, type Stat } from '../../content/specs';
import { IMAGES } from '../../content/site';
import { prefersReducedMotion } from '../../utils/motion';

const fmt = (v: number, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

function Counter({ stat, run }: { stat: Stat; run: boolean }) {
  const [v, setV] = useState(prefersReducedMotion() ? stat.value : 0);
  useEffect(() => {
    if (!run || prefersReducedMotion()) { if (run) setV(stat.value); return; }
    let raf = 0; const t0 = performance.now(), D = 1800;
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / D);
      setV(stat.value * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, stat.value]);
  return (
    <div className="stat">
      <p className="stat-value"><span aria-hidden="true">{fmt(v, stat.decimals)}</span><span className="sr-only">{fmt(stat.value, stat.decimals)}</span><small>{stat.unit}</small></p>
      <p className="stat-label">{stat.label}</p>
      {stat.note && <p className="stat-note">{stat.note}</p>}
    </div>
  );
}

export function Performance() {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setRun(true); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return (
    <Section id="performance" eyebrow="Performance" title={PERFORMANCE.title} intro={PERFORMANCE.intro}>
      <div ref={ref} className="stats reveal">{STATS.map((s) => <Counter key={s.id} stat={s} run={run} />)}</div>
      <p className="fine reveal">{DRAFT_NOTE}</p>
      <figure className="wide-figure reveal"><Photo img={IMAGES.frontQuarter} /></figure>
    </Section>
  );
}

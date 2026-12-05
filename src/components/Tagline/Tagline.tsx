import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import GooeyTextReveal from '../GooeyTextReveal/GooeyTextReveal';

/**
 * "BEYOND THE LIMITS" reveal over Starting frame 1.
 *
 * The tagline is baked into frame 1, so while the reveal runs a pure-black plate hides it and the Gooey effect plays on a
 * glyph layer lifted from that same frame (scripts/make-tagline-mask.py): same typeface, colour, spacing and position.
 * When the reveal ends the plate and the layer are removed in one render and the baked tagline is what remains.
 * Scrolling is locked (html[data-tagline='pending']) until then. If the effect throws or stalls, a timer completes it
 * so the entrance is never blocked.
 */
const FALLBACK_MS = 6500;

class Guard extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

interface Props { ready: boolean; skip: boolean }

export function Tagline({ ready, skip }: Props) {
  const [done, setDone] = useState(skip);
  const [shown, setShown] = useState(false);
  const finished = useRef(skip);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    setDone(true);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.tagline = done ? 'done' : 'pending';
  }, [done]);

  // Start once the loader has handed over; never leave the page locked.
  useEffect(() => {
    if (!ready || finished.current) return;
    const t = window.setTimeout(finish, FALLBACK_MS);
    // Reveal the glyph layer only after GSAP has put it in its blurred start state (two frames after mount).
    let r1 = 0, r2 = 0;
    r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setShown(true)); });
    return () => { clearTimeout(t); cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, [ready, finish]);

  if (done) return null;
  return (
    <div className="tagline-plate" aria-hidden={false}>
      {ready && (
        <Guard onError={finish}>
          <GooeyTextReveal
            delay={0.3}
            duration={1.5}
            blurAmount={0.35}
            className="veltron-tagline"
            onComplete={finish}
          >
            <span className="tagline-glyphs" style={{ visibility: shown ? 'visible' : 'hidden' }}>BEYOND THE LIMITS</span>
          </GooeyTextReveal>
        </Guard>
      )}
    </div>
  );
}

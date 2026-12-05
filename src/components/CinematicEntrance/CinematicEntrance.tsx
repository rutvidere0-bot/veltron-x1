import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ShowroomHero } from '../ShowroomHero/ShowroomHero';
import type { FrameSequenceHandle } from '../FrameSequence/FrameSequence';
import type { FrameCache } from '../../utils/frameCache';
import { prefersReducedMotion, setStage } from '../../utils/motion';
import { progressToFrame } from '../../utils/timeline';

gsap.registerPlugin(ScrollTrigger);
// Mobile address-bar show/hide must not rebuild the pin or move the animation.
ScrollTrigger.config({ ignoreMobileResize: true });

/** Fraction of the scroll length used for frames; the remainder holds the final frame while the hero appears. */
const FRAME_SPAN = 0.94;
/** Seconds. Small on purpose: no visible drifting after the visitor stops scrolling. */
const SMOOTH_TAU = 0.07;

interface Props { cache: FrameCache; rotation: FrameCache; active: boolean }

/**
 * Sticky stage + ScrollTrigger progress → frame index.
 * Sticky (not JS-fixed) pinning avoids the pin jitter seen on iOS momentum scrolling.
 * Scroll length is set in CSS (--entrance-length) per breakpoint.
 */
export function CinematicEntrance({ cache, rotation, active }: Props) {
  const wrapRef = useRef<HTMLElement>(null);
  const seqRef = useRef<FrameSequenceHandle>(null);
  const reduced = useRef(prefersReducedMotion());
  const state = useRef({ cur: 0, target: 0 });

  useEffect(() => {
    const last = cache.total - 1;
    const st0 = state.current;
    st0.cur = st0.target = reduced.current ? last : 0;
    let dir: 1 | -1 = 1;
    let raf = 0;
    let prev = 0;

    // Light critically-damped follow (~70 ms time constant). Turns a single wheel notch (several frames)
    // into a few consecutive frames instead of one jump, and settles within ~0.3 s of the last input.
    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      const diff = st0.target - st0.cur;
      st0.cur = Math.abs(diff) < 0.04 ? st0.target : st0.cur + diff * (1 - Math.exp(-dt / SMOOTH_TAU));
      const idx = Math.round(st0.cur);
      let exact = seqRef.current?.render(idx) ?? true;
      if (!exact) {
        // Exact frame still decoding: show the closest decoded one rather than freezing on a stale frame.
        const n = cache.nearest(idx);
        if (n >= 0) seqRef.current?.render(n);
      }
      if (st0.cur !== st0.target || !exact) raf = requestAnimationFrame(tick);
    };
    const schedule = () => { if (!raf) { prev = performance.now(); raf = requestAnimationFrame(tick); } };
    const offFrame = cache.onFrame(schedule);

    const setTarget = (idx: number) => {
      if (idx === st0.target) return;
      dir = idx > st0.target ? 1 : -1;
      st0.target = idx;
      cache.focus(idx, dir);
      schedule();
    };

    if (reduced.current) {
      setStage('hero');
      cache.focus(last, 1);
      schedule();
      return () => { offFrame(); cancelAnimationFrame(raf); };
    }

    cache.focus(0, 1);
    let stage = '';
    let armed = false;
    let collapsed = false;
    // The intro plays once per page load: when the hero is first reached, the scroll-driven entrance is removed
    // and its section shrinks to one screen (as in reduced motion), so scrolling up shows the hero, never the intro.
    // The scroll position is shifted by the removed height, so nothing on screen moves.
    const collapse = (self: ScrollTrigger) => {
      const el = wrapRef.current;
      if (collapsed || !el) return;
      collapsed = true;
      self.kill();
      const before = el.offsetHeight, y = window.scrollY;
      el.dataset.collapsed = 'true';
      const removed = before - el.offsetHeight;
      window.scrollTo({ top: Math.max(el.offsetTop, y - removed), behavior: 'instant' });
      st0.cur = st0.target = last;
      cache.focus(last, 1);
      schedule();
      stage = 'hero';
      setStage('hero');
    };
    // Once the interactive car is live, free the entrance frames' memory (pinned first/last stay); they reload on scroll-back.
    let trimTimer = 0;
    const onLive = () => { clearTimeout(trimTimer); trimTimer = window.setTimeout(() => cache.trim(), 1500); };
    window.addEventListener('veltron:live', onLive);
    const st = ScrollTrigger.create({
      trigger: wrapRef.current,
      start: 'top top',
      end: 'bottom bottom',
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        if (collapsed) return;
        const p = self.progress;
        if (!armed && p > 0.45) { armed = true; window.dispatchEvent(new Event('veltron:arm360')); }
        setTarget(Math.round(progressToFrame(Math.min(1, p / FRAME_SPAN))));
        const next = p >= FRAME_SPAN ? 'hero' : p > 0.004 ? 'scrolling' : 'intro';
        if (next !== stage && document.documentElement.dataset.stage !== 'loading') {
          stage = next;
          setStage(next);
        }
        if (next === 'hero' && document.documentElement.dataset.stage === 'hero') collapse(self);
      },
    });
    const onResize = () => ScrollTrigger.refresh();
    window.addEventListener('orientationchange', onResize);

    return () => {
      window.removeEventListener('orientationchange', onResize);
      st.kill();
      window.removeEventListener('veltron:live', onLive);
      clearTimeout(trimTimer);
      offFrame();
      cancelAnimationFrame(raf);
    };
  }, [cache]);

  // When loading finishes: paint the correct frame for the current scroll position and reveal the stage.
  useEffect(() => {
    if (!active) return;
    ScrollTrigger.refresh();
    const st = ScrollTrigger.getAll()[0];
    const p = st ? st.progress : 0;
    const idx = reduced.current ? cache.total - 1 : Math.round(progressToFrame(Math.min(1, p / FRAME_SPAN)));
    state.current.cur = state.current.target = idx;
    seqRef.current?.render(idx);
    if (!reduced.current) setStage(p >= FRAME_SPAN ? 'hero' : p > 0.004 ? 'scrolling' : 'intro');
  }, [active, cache]);

  return (
    <section ref={wrapRef} id="overview" className="entrance" data-reduced={reduced.current || undefined} aria-label="VELTRON X1 cinematic entrance">
      <div className="entrance-stage">
        <ShowroomHero ref={seqRef} cache={cache} rotation={rotation} ready={active} reduced={reduced.current} />
      </div>
    </section>
  );
}

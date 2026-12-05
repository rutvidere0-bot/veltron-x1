import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FrameSequence, type FrameSequenceHandle } from '../FrameSequence/FrameSequence';
import { DragHint } from './DragHint';
import { InfoPanel } from './InfoPanel';
import { RotationEngine } from '../../utils/rotationEngine';
import { isConstrainedDevice, type FrameCache } from '../../utils/frameCache';
import { COMPONENTS } from '../../data/components';
import hotspotData from '../../data/hotspots.json';
import rotationAngles from '../../data/rotationAngles.json';

interface Anchor { id: string; component: string; x: number[]; y: number[]; v: number[] }
const ANCHORS = (hotspotData as { anchors: Anchor[] }).anchors;

/** The orientation that best matches the last frame of the scroll entrance (same camera, same pose). */
const START_FRAME = 48;
/** Phones/tablets: one frame every 10° stays decoded, so a fast swipe always has a frame within 5° to show. */
const MOBILE = isConstrainedDevice();
const MOBILE_FALLBACK_DEG = 5;
const SKELETON = (() => {
  const t = rotationAngles as number[], out = new Set<number>();
  for (let a = 0; a < 360; a += 10) {
    let best = 0;
    for (let i = 1; i < t.length; i++) if (Math.abs(t[i] - a) < Math.abs(t[best] - a)) best = i;
    out.add(best);
  }
  return [...out];
})();
const portraitSheet = () => matchMedia('(orientation: portrait) and (max-width: 900px)').matches;
const sideLabel = (id: string) => (id.endsWith('_L') ? ' (left)' : id.endsWith('_R') ? ' (right)' : '');

interface Props { cache: FrameCache }

/**
 * Interactive 360° layer, mounted inside the showroom frame box.
 * Dormant until the scroll entrance reaches its hero state; then fades in over the final entrance frame.
 * Rotation, hotspot tracking and canvas drawing are imperative (no React renders per frame).
 */
export function Showroom360({ cache }: Props) {
  const layerRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const seqRef = useRef<FrameSequenceHandle>(null);
  const hotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const engineRef = useRef<RotationEngine | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const selectedRef = useRef<string | null>(null);

  const select = useCallback((id: string | null) => {
    selectedRef.current = id;
    setSelected(id);
    const surface = surfaceRef.current;
    if (surface) { if (id) surface.dataset.selected = id; else delete surface.dataset.selected; }
    if (id) document.documentElement.dataset.explore = 'true';
  }, []);
  const close = useCallback(() => {
    select(null);
    openerRef.current?.focus({ preventScroll: true });
  }, [select]);

  // Keep the car clear of the panel: slide the stage sideways (drawer) or up (bottom sheet). Orientation is untouched.
  useEffect(() => {
    const shiftEl = layerRef.current?.closest('.stage-shift') as HTMLElement | null;
    const frame = frameRef.current;
    if (!shiftEl || !frame) return;
    const apply = () => {
      if (!selected) { shiftEl.style.setProperty('--shift-x', '0px'); shiftEl.style.setProperty('--shift-y', '0px'); return; }
      if (portraitSheet()) {
        requestAnimationFrame(() => {
          const sheet = document.querySelector<HTMLElement>('.info-panel');
          const h = sheet?.offsetHeight ?? 0;
          const r = frame.getBoundingClientRect();
          const curShift = parseFloat(shiftEl.style.getPropertyValue('--shift-y')) || 0;
          const baseBottom = r.bottom - curShift, baseTop = r.top - curShift;
          const free = window.innerHeight - h - 14;
          const shift = Math.max(Math.min(0, free - baseBottom), 72 - baseTop);
          shiftEl.style.setProperty('--shift-x', '0px');
          shiftEl.style.setProperty('--shift-y', `${Math.min(0, shift)}px`);
        });
      } else {
        const panelW = Math.min(420, window.innerWidth * 0.46);
        shiftEl.style.setProperty('--shift-y', '0px');
        shiftEl.style.setProperty('--shift-x', `${-Math.round(Math.min(panelW * 0.48, 230))}px`);
      }
    };
    apply();
    window.addEventListener('resize', apply);
    return () => window.removeEventListener('resize', apply);
  }, [selected]);

  useEffect(() => {
    const layer = layerRef.current!, surface = surfaceRef.current!, box = frameRef.current!;
    const root = document.documentElement;
    let W = 1, H = 1;
    const ro = new ResizeObserver(() => { W = box.clientWidth; H = box.clientHeight; engine.setActive(live); updateHotspots(engine.frame); });
    let live = false, ready = false, armed = false, full = false;

    const updateHotspots = (idx: number) => {
      for (let i = 0; i < ANCHORS.length; i++) {
        const el = hotRefs.current[i];
        if (!el) continue;
        const a = ANCHORS[i], v = a.v[idx];
        const on = v > 0.5;
        el.style.transform = `translate3d(${a.x[idx] * W}px, ${a.y[idx] * H}px, 0) translate(-50%, -50%)`;
        el.style.opacity = String(v < 0.05 ? 0 : v);
        if (el.dataset.on !== String(on)) { el.dataset.on = String(on); el.tabIndex = on ? 0 : -1; }
      }
    };

    // Hotspots are hidden by default. Mouse: revealed while the pointer is over the car's area. Touch: revealed by a tap on the car, hidden again on drag or after a pause.
    const CAR = { x0: 0.06, x1: 0.94, y0: 0.2, y1: 0.9 };
    let revealT = 0, wasDrag = false;
    const setReveal = (on: boolean) => { if (on) surface.dataset.reveal = 'true'; else delete surface.dataset.reveal; };
    const inCar = (e: PointerEvent) => {
      const r = box.getBoundingClientRect();
      const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
      return fx > CAR.x0 && fx < CAR.x1 && fy > CAR.y0 && fy < CAR.y1;
    };
    const onHover = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (surface.dataset.dragging) return;
      setReveal(inCar(e));
    };
    const onLeave = (e: PointerEvent) => { if (e.pointerType === 'mouse') setReveal(false); };
    const onTap = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') { if (!wasDrag && inCar(e)) setReveal(true); return; }
      if ((e.target as HTMLElement).closest('[data-hotspot]')) return;
      if (wasDrag) return;
      if (inCar(e)) {
        // The tap that reveals must not also activate the hotspot that appears under the finger.
        const swallow = (ev: Event) => ev.stopPropagation();
        surface.addEventListener('click', swallow, { capture: true, once: true });
        window.setTimeout(() => surface.removeEventListener('click', swallow, true), 450);
        setReveal(true); clearTimeout(revealT); revealT = window.setTimeout(() => setReveal(false), 5000); }
    };
    const onDown = (e: PointerEvent) => { wasDrag = false; if (e.pointerType !== 'mouse') clearTimeout(revealT); };
    surface.addEventListener('pointermove', onHover);
    surface.addEventListener('pointerleave', onLeave);
    surface.addEventListener('pointerup', onTap);
    surface.addEventListener('pointerdown', onDown);

    const engine = new RotationEngine({
      cache, surface, startFrame: START_FRAME, angles: rotationAngles as number[],
      fallbackDeg: MOBILE ? MOBILE_FALLBACK_DEG : undefined,
      getSequence: () => seqRef.current,
      onFrame: updateHotspots,
      onDragStart: () => { wasDrag = true; surface.dataset.dragged = 'true'; root.dataset.explore = 'true'; clearTimeout(revealT); setReveal(false); },
      onBackgroundTap: () => { if (selectedRef.current) close(); },
    });
    engineRef.current = engine;
    ro.observe(box);

    const startLoading = () => {
      if (armed) return;
      armed = true;
      cache.setConcurrency(2);
      cache.focus(START_FRAME, 1);
      const crit = Array.from({ length: 25 }, (_, k) => (START_FRAME - 12 + k + cache.total) % cache.total);
      cache.setCritical(crit);
      cache.whenLoaded([START_FRAME], 90000).then((ok) => { if (ok) { ready = true; evaluate(); } });
    };
    const goLive = () => {
      if (live) return;
      live = true;
      engine.setActive(true);
      if (!full) { full = true; cache.releaseCritical(); cache.setConcurrency(6); if (MOBILE) cache.setSkeleton(SKELETON); }
      layer.dataset.live = 'true';
      surface.tabIndex = 0;
      updateHotspots(engine.frame);
      window.dispatchEvent(new Event('veltron:live'));
    };
    const goOffline = () => {
      if (!live) return;
      live = false;
      layer.dataset.live = 'false';
      surface.tabIndex = -1;
      engine.setActive(false);
      select(null);
      delete root.dataset.explore;
    };
    const evaluate = () => {
      const stage = root.dataset.stage;
      if (stage === 'hero') { startLoading(); if (ready) goLive(); }
      else goOffline();
    };

    const mo = new MutationObserver(evaluate);
    mo.observe(root, { attributes: true, attributeFilter: ['data-stage'] });
    window.addEventListener('veltron:arm360', startLoading);
    evaluate();

    return () => {
      mo.disconnect(); ro.disconnect(); clearTimeout(revealT);
      surface.removeEventListener('pointermove', onHover); surface.removeEventListener('pointerleave', onLeave);
      surface.removeEventListener('pointerup', onTap); surface.removeEventListener('pointerdown', onDown);
      window.removeEventListener('veltron:arm360', startLoading);
      engine.destroy();
      engineRef.current = null;
    };
  }, [cache, close, select]);

  const hotspots = useMemo(() => ANCHORS.map((a, i) => (
    <button
      key={a.id}
      ref={(el) => { hotRefs.current[i] = el; }}
      type="button"
      className="hotspot"
      data-hotspot={a.component}
      data-component={a.component}
      tabIndex={-1}
      aria-label={`${COMPONENTS[a.component]?.name ?? a.component}${sideLabel(a.id)}`}
      onClick={(e) => { openerRef.current = e.currentTarget; select(a.component); }}
    >
      <i className="hs-ring" /><i className="hs-dot" />
      <span className="hs-label">{COMPONENTS[a.component]?.name}</span>
    </button>
  )), [select]);

  return (
    <>
      <div ref={layerRef} className="rot-layer" data-live="false">
        <div
          ref={surfaceRef}
          className="rot-surface"
          tabIndex={-1}
          role="group"
          aria-label="Interactive 360 degree view of the VELTRON X1. Drag horizontally to rotate, or use the left and right arrow keys."
        >
          <FrameSequence ref={seqRef} cache={cache} className="stage-canvas rot-canvas" label="VELTRON X1 in Titanium Silver, shown from the current viewing angle." />
          <div ref={frameRef} className="frame-box">
            <DragHint />
            <div className="hotspots">{hotspots}</div>
          </div>
        </div>
      </div>
      <InfoPanel selected={selected} onClose={close} />
    </>
  );
}

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { FrameCache } from '../../utils/frameCache';

export interface FrameSequenceHandle {
  /** Paint frame `index`. Returns false (and keeps the previous image) if it is not decoded yet. */
  render(index: number): boolean;
  readonly lastIndex: number;
}

interface Props { cache: FrameCache; label: string; className?: string }

// The source is 1280 px wide: backing beyond ~1.5x adds no real detail, only fill cost.
const MAX_BACKING_WIDTH = 1920;
const MAX_BACKING_PIXELS = 3_400_000;
/** Source rows/columns sampled for the edge continuation. */
const EDGE = 3;

interface Geo { cw: number; ch: number; fx: number; fy: number; fw: number; fh: number }

/**
 * Full-stage canvas renderer.
 * The 16:9 frame is always drawn complete, un-cropped and un-stretched, centred in the stage (the "contain" rectangle).
 * Any stage area outside it is filled by continuing the frame's own outermost pixels outwards (edge extension), so the
 * showroom's wall, red light and floor run on to the screen edges. The canvas is larger than the stage by a CSS "bleed"
 * on the shift axis, so sliding the stage for the info panel never exposes an empty edge.
 * No React state is touched while rendering.
 */
export const FrameSequence = forwardRef<FrameSequenceHandle, Props>(({ cache, label, className }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const last = useRef(-1);
  const lastSrc = useRef<CanvasImageSource | null>(null);
  const geo = useRef<Geo | null>(null);
  const hStrip = useRef<HTMLCanvasElement>(Object.assign(document.createElement('canvas'), { width: 120, height: 1 }));
  const vStrip = useRef<HTMLCanvasElement>(Object.assign(document.createElement('canvas'), { width: 1, height: 68 }));

  const paint = (src: CanvasImageSource) => {
    const c = canvasRef.current, g = geo.current;
    const ctx = c?.getContext('2d', { alpha: false });
    if (!c || !ctx || !g) return;
    const sw = cache.manifest.width, sh = cache.manifest.height;
    const { cw, ch, fx, fy, fw, fh } = g;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const right = cw - (fx + fw), below = ch - (fy + fh);
    // Edge strips are first reduced to a handful of samples (a soft, glow-like continuation rather than hard streaks), then stretched outwards.
    const hs = hStrip.current, vs = vStrip.current;
    if (fy > 0.5 || below > 0.5) {
      const c2 = hs.getContext('2d')!; c2.imageSmoothingEnabled = true; c2.imageSmoothingQuality = 'high';
      if (fy > 0.5) { c2.drawImage(src, 0, 0, sw, EDGE, 0, 0, hs.width, 1); ctx.drawImage(hs, 0, 0, hs.width, 1, fx, 0, fw, fy); }
      if (below > 0.5) { c2.drawImage(src, 0, sh - EDGE, sw, EDGE, 0, 0, hs.width, 1); ctx.drawImage(hs, 0, 0, hs.width, 1, fx, fy + fh, fw, below); }
    }
    if (fx > 0.5 || right > 0.5) {
      const c2 = vs.getContext('2d')!; c2.imageSmoothingEnabled = true; c2.imageSmoothingQuality = 'high';
      if (fx > 0.5) { c2.drawImage(src, 0, 0, EDGE, sh, 0, 0, 1, vs.height); ctx.drawImage(vs, 0, 0, 1, vs.height, 0, fy, fx, fh); }
      if (right > 0.5) { c2.drawImage(src, sw - EDGE, 0, EDGE, sh, 0, 0, 1, vs.height); ctx.drawImage(vs, 0, 0, 1, vs.height, fx + fw, fy, right, fh); }
    }
    if (fx > 0.5 && fy > 0.5) ctx.drawImage(src, 0, 0, EDGE, EDGE, 0, 0, fx, fy);
    if (right > 0.5 && fy > 0.5) ctx.drawImage(src, sw - EDGE, 0, EDGE, EDGE, fx + fw, 0, right, fy);
    if (fx > 0.5 && below > 0.5) ctx.drawImage(src, 0, sh - EDGE, EDGE, EDGE, 0, fy + fh, fx, below);
    if (right > 0.5 && below > 0.5) ctx.drawImage(src, sw - EDGE, sh - EDGE, EDGE, EDGE, fx + fw, fy + fh, right, below);
    ctx.drawImage(src, fx, fy, fw, fh);
  };

  useImperativeHandle(ref, () => ({
    render(index) {
      const src = cache.get(index);
      if (!src) return false;
      if (index !== last.current) { paint(src); last.current = index; lastSrc.current = src; }
      return true;
    },
    get lastIndex() { return last.current; },
  }), [cache]);

  useEffect(() => {
    const c = canvasRef.current!;
    const size = () => {
      const stage = c.parentElement;
      const cssW = c.clientWidth, cssH = c.clientHeight;
      if (!stage || !cssW || !cssH) return;
      const viewW = stage.clientWidth, viewH = stage.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      let k = Math.min(dpr, MAX_BACKING_WIDTH / cssW);
      if (cssW * cssH * k * k > MAX_BACKING_PIXELS) k = Math.sqrt(MAX_BACKING_PIXELS / (cssW * cssH));
      const w = Math.max(1, Math.round(cssW * k)), h = Math.max(1, Math.round(cssH * k));
      // The contain rectangle (identical to the CSS .frame-box), expressed in backing pixels.
      const fwCss = Math.min(viewW, (viewH * cache.manifest.width) / cache.manifest.height);
      const fhCss = (fwCss * cache.manifest.height) / cache.manifest.width;
      const fxCss = (cssW - fwCss) / 2, fyCss = (cssH - fhCss) / 2;
      geo.current = { cw: w, ch: h, fx: fxCss * k, fy: fyCss * k, fw: fwCss * k, fh: fhCss * k };
      if (c.width === w && c.height === h) {
        const src = last.current >= 0 ? cache.get(last.current) : lastSrc.current;
        if (src) paint(src);
        return;
      }
      c.width = w; c.height = h; // resets the bitmap, so repaint right away
      const src = last.current >= 0 ? cache.get(last.current) : undefined;
      if (src) paint(src);
      else if (lastSrc.current) paint(lastSrc.current);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(c);
    if (c.parentElement) ro.observe(c.parentElement);
    window.addEventListener('orientationchange', size);
    return () => { ro.disconnect(); window.removeEventListener('orientationchange', size); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cache]);

  return <canvas ref={canvasRef} className={className ? `frame-canvas ${className}` : 'frame-canvas'} role="img" aria-label={label} />;
});
FrameSequence.displayName = 'FrameSequence';

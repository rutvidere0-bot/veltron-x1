import type { FrameCache } from './frameCache';
import type { FrameSequenceHandle } from '../components/FrameSequence/FrameSequence';

export interface RotationEngineOptions {
  cache: FrameCache;
  getSequence: () => FrameSequenceHandle | null;
  surface: HTMLElement;
  /** Called (inside rAF) whenever a different frame is put on screen. */
  onFrame: (index: number) => void;
  onDragStart: () => void;
  /** A tap/click on the stage that did not hit a hotspot and did not drag. */
  onBackgroundTap: () => void;
  startFrame: number;
  /** Cumulative turntable angle (degrees, 0 at frame 0, increasing) of every frame. When given, drag maps to
   *  equal angles rather than equal frame counts, which evens out an eased source video. */
  angles?: number[];
  /** Mobile: while the exact frame is still decoding, show the nearest decoded one if it is within this many degrees
   *  (or within twice the angle turned this screen refresh). Without it, the frame-count rule below applies. */
  fallbackDeg?: number;
}

const TOUCH_SLOP = 10;
const MOUSE_SLOP = 6;
const DRAG_TAU = 0.03;   // seconds; keeps the car locked to the finger/cursor
const KEY_TAU = 0.06;

const mod = (a: number, n: number) => ((a % n) + n) % n;

/**
 * Drag-to-rotate controller for the 360° sequence.
 *  - horizontal drag rotates, no inertia: releasing stops the car on the current frame
 *  - dragging right moves the near side of the car to the right (frame index decreases)
 *  - touch-action: pan-y on the surface lets vertical swipes scroll the page
 *  - all state is plain fields; nothing here triggers a React render
 */
export class RotationEngine {
  private n: number;
  /** Position is kept in angle units: degrees with an angle table, frames without one. */
  private ang: number[];
  private period: number;
  private cur: number;
  private target: number;
  private shown = -1;
  private dir: 1 | -1 = 1;
  private raf = 0;
  private prev = 0;
  private active = false;
  private dragging = false;
  private pid = -1;
  private startX = 0; private startY = 0; private startTarget = 0;
  private isTouch = false;
  private box = { w: 1000 };
  private ro: ResizeObserver;
  private offFrame: () => void;

  constructor(private o: RotationEngineOptions) {
    this.n = o.cache.total;
    const table = o.angles && o.angles.length === this.n ? o.angles : null;
    this.ang = table ?? Array.from({ length: this.n }, (_, i) => i);
    this.period = table ? 360 : this.n;
    this.cur = this.target = this.ang[o.startFrame];
    const s = o.surface;
    s.addEventListener('pointerdown', this.down);
    s.addEventListener('pointermove', this.move);
    s.addEventListener('pointerup', this.up);
    s.addEventListener('pointercancel', this.cancel);
    s.addEventListener('keydown', this.key);
    this.ro = new ResizeObserver(() => { this.box.w = s.clientWidth || 1000; });
    this.ro.observe(s);
    this.offFrame = o.cache.onFrame(() => this.schedule());
  }

  get frame() { return mod(Math.round(this.frameAt(this.cur)), this.n); }

  /** Fractional frame index (0 … n) shown at an angle. */
  private frameAt(a: number) {
    const w = mod(a, this.period), t = this.ang;
    let lo = 0, hi = this.n - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (t[m] <= w) lo = m; else hi = m - 1; }
    const next = lo + 1 < this.n ? t[lo + 1] : this.period;
    return lo + (next > t[lo] ? (w - t[lo]) / (next - t[lo]) : 0);
  }

  /** The angle of the frame nearest to angle a, on the same turn as a. */
  private snapAngle(a: number) {
    const r = Math.round(this.frameAt(a));
    return Math.floor(a / this.period) * this.period + (r >= this.n ? this.period : this.ang[r]);
  }
  get isDragging() { return this.dragging; }

  setActive(on: boolean) {
    this.active = on;
    if (!on) this.endDrag(false);
    if (on) { this.shown = -1; this.schedule(); } // repaint the preserved angle
  }

  /** Pixels of drag per degree (per frame without a table): a full-width drag turns the car about 200°. */
  private ppf() { return Math.min(7, Math.max(2.2, this.box.w / 215)); }

  private down = (e: PointerEvent) => {
    if (!this.active || this.pid !== -1) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.pid = e.pointerId;
    this.isTouch = e.pointerType !== 'mouse';
    this.startX = e.clientX; this.startY = e.clientY; this.startTarget = this.target;
    this.dragging = false;
  };

  private move = (e: PointerEvent) => {
    if (e.pointerId !== this.pid) return;
    const dx = e.clientX - this.startX, dy = e.clientY - this.startY;
    if (!this.dragging) {
      if (Math.hypot(dx, dy) < (this.isTouch ? TOUCH_SLOP : MOUSE_SLOP)) return;
      // Vertical intent on touch: stand down so the browser can scroll the page.
      if (this.isTouch && Math.abs(dy) > Math.abs(dx) * 1.2) { this.pid = -1; return; }
      this.dragging = true;
      try { this.o.surface.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
      this.o.surface.dataset.dragging = 'true';
      this.o.onDragStart();
      this.startX = e.clientX; this.startTarget = this.target; // rebase: no jump when the drag begins
      return;
    }
    this.target = this.startTarget - (e.clientX - this.startX) / this.ppf();
    const d = this.target - this.cur;
    if (d !== 0) this.dir = d > 0 ? 1 : -1;
    this.schedule();
  };

  private up = (e: PointerEvent) => {
    if (e.pointerId !== this.pid) return;
    const wasDragging = this.dragging;
    this.endDrag(true);
    if (!wasDragging && !(e.target as HTMLElement | null)?.closest('[data-hotspot]')) this.o.onBackgroundTap();
  };

  private cancel = (e: PointerEvent) => { if (e.pointerId === this.pid) this.endDrag(true); };

  /** Stop immediately on the frame currently under the finger. */
  private endDrag(snap: boolean) {
    if (this.pid !== -1) { try { this.o.surface.releasePointerCapture(this.pid); } catch { /* not captured */ } }
    this.pid = -1;
    this.dragging = false;
    delete this.o.surface.dataset.dragging;
    if (snap) { this.cur = this.target = this.snapAngle(this.cur); this.schedule(); }
  }

  private key = (e: KeyboardEvent) => {
    if (!this.active) return;
    const step = e.shiftKey ? 12 : 4;
    if (e.key === 'ArrowLeft') this.target += step;       // near side moves left, like dragging left
    else if (e.key === 'ArrowRight') this.target -= step;
    else return;
    this.dir = e.key === 'ArrowLeft' ? 1 : -1;
    e.preventDefault();
    this.o.onDragStart();
    this.schedule();
  };

  private schedule() { if (!this.raf) { this.prev = performance.now(); this.raf = requestAnimationFrame(this.tick); } }

  private tick = (now: number) => {
    this.raf = 0;
    if (!this.active) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.prev) / 1000));
    this.prev = now;
    const diff = this.target - this.cur;
    const before = this.frameAt(this.cur), beforeA = this.cur;
    if (Math.abs(diff) < 0.02) this.cur = this.target;
    else this.cur += diff * (1 - Math.exp(-dt / (this.dragging ? DRAG_TAU : KEY_TAU)));
    const pos = this.frameAt(this.cur);
    // Frames advanced per screen refresh: at speed only every Nth frame is ever shown, so prefetch at that stride.
    const moved = Math.abs(pos - before);
    const stride = Math.min(8, Math.max(1, Math.round(Math.min(moved, this.n - moved))));

    const want = mod(Math.round(pos), this.n);
    const seq = this.o.getSequence();
    let drawn = want;
    let exact = seq?.render(want) ?? false;
    if (!exact && seq) {
      // Not decoded yet: use a decoded neighbour within a few frames, otherwise keep what is on screen.
      const near = this.o.cache.nearest(want);
      let close: boolean;
      if (near < 0) close = false;
      else if (this.o.fallbackDeg !== undefined) {
        const da = Math.abs(this.ang[near] - this.ang[want]), circ = Math.min(da, this.period - da);
        close = circ <= Math.max(this.o.fallbackDeg, Math.abs(this.cur - beforeA) * 2);
      } else {
        const d = Math.min(Math.abs(near - want), this.n - Math.abs(near - want));
        close = d <= Math.max(8, stride * 2);
      }
      if (close && seq.render(near)) drawn = near; else drawn = this.shown;
    }
    if (drawn !== this.shown && drawn >= 0) {
      this.shown = drawn;
      this.o.cache.focus(want, this.dir, stride);
      this.o.onFrame(drawn);
    } else if (this.shown >= 0) {
      this.o.cache.focus(want, this.dir, stride);
    }

    if (this.cur !== this.target || !exact) this.raf = requestAnimationFrame(this.tick);
    else {
      // keep numbers small: normalise the angle while idle
      const k = Math.floor(this.cur / this.period) * this.period;
      if (k !== 0) { this.cur -= k; this.target -= k; this.startTarget -= k; }
    }
  };

  destroy() {
    const s = this.o.surface;
    s.removeEventListener('pointerdown', this.down);
    s.removeEventListener('pointermove', this.move);
    s.removeEventListener('pointerup', this.up);
    s.removeEventListener('pointercancel', this.cancel);
    s.removeEventListener('keydown', this.key);
    this.ro.disconnect();
    this.offFrame();
    cancelAnimationFrame(this.raf);
  }
}

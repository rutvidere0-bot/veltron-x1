/**
 * Frame-based stand-in for the loader video, used only when the browser refuses to autoplay it
 * (iOS Low Power Mode, Safari "Never Auto-Play", Firefox "Block Audio and Video", data savers…).
 *
 * The frames are the video's own 120 frames (24 fps, 5.0 s), scaled to 672×378: the largest size the
 * loader is ever shown at (224 CSS px × 3 DPR), so nothing visible is lost. Played on a <canvas>
 * with the same CSS as the video, on the video's clock (frame i is shown from i/24 s), so timing and
 * look match. If a frame is late on a slow network the clock holds on the current frame instead of
 * skipping, so the animation never jumps.
 */
const FPS = 24;
const COUNT = 120;
const CONCURRENCY = 6;
/** Frames buffered before playback starts (1 s). The rest stream in while it plays. */
const START_BUFFER = 24;
/** Give up (hand back to the loader's normal "done" path) if frames cannot be loaded. */
const STALL_MS = 6000;

export const LOADER_FRAME_WIDTH = 672;
export const LOADER_FRAME_HEIGHT = 378;

const frameUrl = (i: number) =>
  `${import.meta.env.BASE_URL}assets/loading/frames/frame_${String(i + 1).padStart(4, '0')}.webp`;

/** Plays the frame sequence into `canvas`. Calls `onEnd` once, after the last frame (or on failure). Returns a cancel function. */
export function playLoaderFallback(canvas: HTMLCanvasElement, onEnd: () => void): () => void {
  const ctx = canvas.getContext('2d', { alpha: false });
  const frames: (HTMLImageElement | undefined)[] = new Array(COUNT);
  let cancelled = false, ended = false, next = 0, inflight = 0, raf = 0;
  let clock = 0;          // ms of animation already shown
  let last = 0;           // rAF timestamp of the previous tick
  let shown = -1;         // index currently on the canvas
  let started = false;
  let waitingSince = performance.now();

  const finish = () => { if (ended || cancelled) return; ended = true; cancelAnimationFrame(raf); onEnd(); };
  if (!ctx) { finish(); return () => { cancelled = true; }; }
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const load = (i: number, attempt = 0) => {
    inflight++;
    const img = new Image();
    img.decoding = 'async';
    const settle = () => { inflight--; pump(); };
    img.onload = () => {
      const ready = () => { if (!cancelled) frames[i] = img; settle(); };
      // decode() keeps the draw on the main thread jank-free; older engines just draw the loaded image.
      if (typeof img.decode === 'function') img.decode().then(ready, ready); else ready();
    };
    img.onerror = () => {
      if (attempt < 2 && !cancelled) { inflight--; setTimeout(() => load(i, attempt + 1), 250 * (attempt + 1)); }
      else settle();
    };
    img.src = frameUrl(i);
  };
  const pump = () => {
    while (!cancelled && inflight < CONCURRENCY && next < COUNT) load(next++);
  };
  pump();

  const tick = (now: number) => {
    if (cancelled || ended) return;
    if (!started) {
      let buffered = 0;
      while (buffered < START_BUFFER && frames[buffered]) buffered++;
      if (buffered >= START_BUFFER || (next >= COUNT && inflight === 0 && frames[0])) { started = true; last = now; waitingSince = now; }
      else if (now - waitingSince > STALL_MS) { finish(); return; }
      raf = requestAnimationFrame(tick);
      return;
    }
    const dt = now - last; // wall clock, like the video: throttled/background tabs stay on time
    last = now;
    const target = Math.min(COUNT - 1, Math.floor(((clock + dt) / 1000) * FPS));
    if (target === shown || frames[target]) {
      clock += dt;
      waitingSince = now;
      if (target !== shown) { ctx.drawImage(frames[target]!, 0, 0, canvas.width, canvas.height); shown = target; }
    } else if (now - waitingSince > STALL_MS) {
      finish(); return;                     // network gave up: let the loader continue
    } // else: frame late, hold the current one and don't advance the clock
    if (clock >= (COUNT / FPS) * 1000) { finish(); return; }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return () => { cancelled = true; cancelAnimationFrame(raf); };
}

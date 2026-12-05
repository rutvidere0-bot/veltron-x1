/**
 * Scroll → frame time remap for the 240-frame entrance.
 *
 * Measured camera push-in (feature tracking between consecutive frames): a constant +2.07 % scale per frame up to
 * frame 110, then +0.09…0.3 % per frame from frame 111 on. A linear scroll→frame mapping therefore makes the camera
 * stop dead at that frame. Here frames-per-scroll (R) is eased down into the join and eased back up after it, so
 * the on-screen speed (zoom per scroll distance = zoom/frame × R) stays continuous. Pure function of progress, so
 * it behaves identically in both scroll directions. No frames are altered or generated.
 */
export const FRAME_COUNT = 240;
const JOIN = 110;         // 0-based index of frame_0111, the first frame of the slow push-in
const EASE_IN_FROM = 84;  // start decelerating the scroll→frame rate here
const EASE_OUT_TO = 168;  // back to 1 frame per unit here
const R_JOIN_BEFORE = 0.27;
const R_JOIN_AFTER = 4.7;

const smooth = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

/** Frames advanced per unit of scroll at frame index i (1 = linear). */
export function rate(i: number): number {
  if (i < EASE_IN_FROM) return 1;
  if (i < JOIN) return 1 + (R_JOIN_BEFORE - 1) * smooth((i - EASE_IN_FROM) / (JOIN - EASE_IN_FROM));
  if (i < EASE_OUT_TO) return 1 + (R_JOIN_AFTER - 1) * (1 - smooth((i - JOIN) / (EASE_OUT_TO - JOIN)));
  return 1;
}

// cum[i] = scroll length needed to reach frame i (each frame costs 1/rate).
const cum = new Float64Array(FRAME_COUNT);
for (let i = 1; i < FRAME_COUNT; i++) cum[i] = cum[i - 1] + 1 / rate(i - 0.5);
const TOTAL = cum[FRAME_COUNT - 1];

/** progress 0…1 → fractional frame index 0…239 */
export function progressToFrame(p: number): number {
  const target = Math.min(1, Math.max(0, p)) * TOTAL;
  let lo = 0, hi = FRAME_COUNT - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= target) lo = mid; else hi = mid; }
  const span = cum[hi] - cum[lo] || 1;
  return lo + (target - cum[lo]) / span;
}
export function frameToProgress(f: number): number {
  const lo = Math.min(FRAME_COUNT - 2, Math.max(0, Math.floor(f)));
  return (cum[lo] + (f - lo) * (cum[lo + 1] - cum[lo])) / TOTAL;
}

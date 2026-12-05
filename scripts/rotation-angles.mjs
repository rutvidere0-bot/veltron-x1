// Derives the real turntable angle of every 360° frame from the tracked hotspots, so drag can map to
// equal angles instead of equal frame counts. The source video eases in and out around the front view
// (about 0.4° per frame there, up to about 2° elsewhere); a linear frame mapping makes the car feel stuck
// near the front and jumpy at the sides.
// Method: for the left/right headlight and taillight pairs, the pair's horizontal separation ~ cos θ and its
// midpoint offset ~ sin θ, so atan2 gives the yaw per frame. Steps of both pairs are averaged, lightly
// smoothed and normalised to 360°. Output: src/data/rotationAngles.json, cumulative degrees per frame.
// Usage: node scripts/rotation-angles.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../src/data/hotspots.json', import.meta.url), 'utf8'));
const byId = Object.fromEntries(data.anchors.map((a) => [a.id, a]));
const n = data.anchors[0].x.length;

function yaw(l, r) {
  const xl = byId[l].x, xr = byId[r].x;
  const diff = xl.map((_, i) => xr[i] - xl[i]);
  const mid = xl.map((_, i) => (xr[i] + xl[i]) / 2);
  const cx = (Math.max(...mid) + Math.min(...mid)) / 2;
  const mm = Math.max(...mid.map((m) => Math.abs(m - cx))) || 1;
  const dd = Math.max(...diff.map(Math.abs)) || 1;
  const out = [];
  for (let i = 0; i < n; i++) {
    let t = (Math.atan2((mid[i] - cx) / mm, diff[i] / dd) * 180) / Math.PI;
    if (i) { const p = out[i - 1]; while (t - p > 180) t -= 360; while (t - p < -180) t += 360; }
    out.push(t);
  }
  const sign = out[n - 1] - out[0] >= 0 ? 1 : -1;
  return out.map((t) => sign * (t - out[0]));
}

const steps = (u) => { const s = u.slice(1).map((v, i) => v - u[i]); s.push(360 - s.reduce((a, b) => a + b, 0)); return s; };
const a = steps(yaw('headlight_L', 'headlight_R')), b = steps(yaw('taillight_L', 'taillight_R'));
const raw = a.map((v, i) => (v + b[i]) / 2);
const K = 3;
let sm = raw.map((_, i) => { let s = 0; for (let j = -K; j <= K; j++) s += raw[(i + j + n) % n]; return Math.max(0.15, s / (2 * K + 1)); });
const total = sm.reduce((x, y) => x + y, 0);
sm = sm.map((v) => (v * 360) / total);
const cum = [0];
for (let i = 0; i < n - 1; i++) cum.push(cum[i] + sm[i]);
writeFileSync(new URL('../src/data/rotationAngles.json', import.meta.url), JSON.stringify(cum.map((v) => Math.round(v * 1000) / 1000)) + '\n');
console.log(`rotationAngles.json: ${n} frames, step ${Math.min(...sm).toFixed(2)}°–${Math.max(...sm).toFixed(2)}°`);

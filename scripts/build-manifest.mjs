// Verifies public/assets/starting and writes src/data/frameManifest.json.
// Fails the build if frames are missing, mis-ordered, not PNG, or differ in size.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const SEQUENCES = [
  { dir: 'public/assets/starting', rel: 'assets/starting', expected: 240, out: 'src/data/frameManifest.json' },
  { dir: 'public/assets/360', rel: 'assets/360', expected: 360, out: 'src/data/rotationManifest.json' },
];
for (const seq of SEQUENCES) build(seq);

function build({ dir, rel, expected: EXPECTED, out }) {
const files = readdirSync(dir).filter((f) => /^frame_\d{4}\.png$/.test(f)).sort();
const fail = (m) => { console.error('MANIFEST ERROR:', m); process.exit(1); };

if (files.length !== EXPECTED) fail(`expected ${EXPECTED} frames, found ${files.length}`);
const frames = [];
const hashes = new Map();
let w0, h0, bytes = 0;
files.forEach((f, i) => {
  if (f !== `frame_${String(i + 1).padStart(4, '0')}.png`) fail(`gap or misorder at ${f}`);
  const b = readFileSync(`${dir}/${f}`);
  if (b.readUInt32BE(0) !== 0x89504e47) fail(`${f} is not a PNG`);
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
  if (i === 0) { w0 = w; h0 = h; } else if (w !== w0 || h !== h0) fail(`${f} is ${w}x${h}, expected ${w0}x${h0}`);
  const hash = createHash('md5').update(b).digest('hex');
  if (hashes.has(hash)) fail(`${f} is byte-identical to ${hashes.get(hash)}`);
  hashes.set(hash, f);
  bytes += b.length;
  frames.push({ index: i, path: `${rel}/${f}`, bytes: b.length });
});
const manifest = { total: EXPECTED, width: w0, height: h0, sourceFps: 24, totalBytes: bytes, frames };
writeFileSync(out, JSON.stringify(manifest, null, 1));
console.log(`${dir} manifest ok: ${EXPECTED} frames, ${w0}x${h0}, ${(bytes / 1e6).toFixed(1)} MB`);
}

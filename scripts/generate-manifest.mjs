// Builds src/data/frameManifest.json from the extracted Starting frames.
// Reads PNG headers only - it never rewrites or re-encodes an image.
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'public/assets/starting');
const out = join(root, 'src/data/frameManifest.json');

export function readFrames() {
  const files = readdirSync(dir).filter((f) => f.endsWith('.png')).sort();
  return files.map((file) => {
    const buf = readFileSync(join(dir, file));
    const sig = buf.subarray(0, 8).toString('hex');
    if (sig !== '89504e470d0a1a0a') throw new Error(`${file}: not a PNG`);
    // A complete PNG ends with an IEND chunk (length 0, type IEND, fixed CRC).
    if (buf.subarray(buf.length - 8, buf.length - 4).toString() !== 'IEND')
      throw new Error(`${file}: truncated PNG (no IEND chunk)`);
    return {
      file,
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
      bytes: statSync(join(dir, file)).size,
    };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const frames = readFrames().map((f, i) => ({ index: i, ...f }));
  const manifest = {
    count: frames.length,
    sourceFps: 24,
    basePath: 'assets/starting/',
    width: frames[0].width,
    height: frames[0].height,
    totalBytes: frames.reduce((s, f) => s + f.bytes, 0),
    frames,
  };
  writeFileSync(out, JSON.stringify(manifest, null, 1) + '\n');
  console.log(`manifest: ${manifest.count} frames, ${manifest.width}x${manifest.height}, ${(manifest.totalBytes / 1e6).toFixed(1)} MB`);
}

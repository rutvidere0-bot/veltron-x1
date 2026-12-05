// Fails the build if the manifest and the files on disk disagree.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFrames } from './generate-manifest.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const EXPECTED = 240;
const manifest = JSON.parse(readFileSync(join(root, 'src/data/frameManifest.json'), 'utf8'));
const disk = readFrames();
const errors = [];

if (disk.length !== EXPECTED) errors.push(`expected ${EXPECTED} frames on disk, found ${disk.length}`);
if (manifest.count !== disk.length) errors.push(`manifest count ${manifest.count} != disk ${disk.length}`);
disk.forEach((f, i) => {
  const name = `frame_${String(i + 1).padStart(4, '0')}.png`;
  if (f.file !== name) errors.push(`position ${i}: expected ${name}, found ${f.file}`);
  const m = manifest.frames[i];
  if (!m || m.file !== f.file || m.width !== f.width || m.height !== f.height || m.bytes !== f.bytes)
    errors.push(`manifest entry ${i} does not match ${f.file}`);
  if (f.width !== manifest.width || f.height !== manifest.height)
    errors.push(`${f.file}: ${f.width}x${f.height} differs from ${manifest.width}x${manifest.height}`);
});

if (errors.length) {
  console.error('Asset verification FAILED:\n - ' + errors.join('\n - '));
  process.exit(1);
}
console.log(`Asset verification passed: ${disk.length} frames, ${manifest.width}x${manifest.height}, all headers valid, manifest in sync.`);

import manifestJson from '../data/frameManifest.json';
import rotationJson from '../data/rotationManifest.json';

export interface FrameEntry { index: number; path: string; bytes: number }
export interface FrameManifest {
  total: number; width: number; height: number; sourceFps: number; totalBytes: number; frames: FrameEntry[];
}
export const frameManifest = manifestJson as FrameManifest;
export const rotationManifest = rotationJson as FrameManifest;

export type FrameSource = ImageBitmap | HTMLImageElement;

export interface FrameCacheOptions {
  /** Max simultaneous network requests. */
  concurrency: number;
  /** Frames to keep prefetched in the direction of travel. */
  ahead: number;
  /** Frames to keep prefetched against the direction of travel. */
  behind: number;
  /** Upper bound of decoded frames held in memory (≈3.7 MB each at 1280x720). */
  maxDecoded: number;
  /** Compressed PNG bytes kept in memory so decoding never waits on the network (≈0.7 MB each). */
  blobAhead: number;
  blobBehind: number;
  /** Max simultaneous decodes. */
  decodeConcurrency: number;
  /** Treat the sequence as a seamless loop (360° turntable): indices wrap, distances are circular. */
  loop?: boolean;
  /**
   * After the prefetch window is full, download every remaining frame once, nearest first, so the whole
   * sequence sits in the browser's HTTP cache. Only frames inside the byte window are kept in memory;
   * the rest are re-read from the HTTP cache (milliseconds) when the playhead gets there.
   */
  warmAll?: boolean;
  /** Decode in background workers instead of on the main thread (used on touch WebKit, i.e. iPhone/iPad). */
  offThreadDecode?: boolean;
}

/**
 * Small pool of decode workers, shared by every cache that asks for it. In WebKit, createImageBitmap on the main
 * thread decodes synchronously (measured in Safari: up to 36 ms stalls per batch), which delays touch events and
 * painting; in a worker the same decode runs beside the page. Falls back to main-thread decoding if workers fail.
 */
class DecodePool {
  private workers: Worker[] = [];
  private pending = new Map<number, { resolve: (b: ImageBitmap) => void; reject: (e: Error) => void }>();
  private seq = 0;
  broken = false;
  constructor(size: number) {
    try {
      for (let k = 0; k < size; k++) {
        const w = new Worker(new URL('./decodeWorker.ts', import.meta.url), { type: 'module' });
        w.onmessage = (e: MessageEvent<{ id: number; bmp: ImageBitmap | null }>) => {
          const p = this.pending.get(e.data.id);
          if (!p) return;
          this.pending.delete(e.data.id);
          if (e.data.bmp) p.resolve(e.data.bmp); else p.reject(new Error('decode failed'));
        };
        w.onerror = () => this.fail();
        this.workers.push(w);
      }
    } catch { this.fail(); }
  }
  private fail() {
    this.broken = true;
    this.workers.forEach((w) => w.terminate());
    this.workers = [];
    this.pending.forEach((p) => p.reject(new Error('worker unavailable')));
    this.pending.clear();
  }
  decode(blob: Blob): Promise<ImageBitmap> {
    if (this.broken || !this.workers.length) return Promise.reject(new Error('worker unavailable'));
    const id = this.seq++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.workers[id % this.workers.length].postMessage({ id, blob });
    });
  }
}
let pool: DecodePool | null = null;
const decodePool = () => (pool ??= new DecodePool(2));

const MAX_ATTEMPTS = 3;

/**
 * Bounded, prioritised frame store. Reusable by the Phase 2 360° renderer:
 * construct it with that sequence's manifest and base path.
 *  - frames are fetched with limited concurrency
 *  - the wanted window follows the scroll position and direction
 *  - decoded frames outside the window are evicted (farthest first)
 *  - first and last frames stay resident
 */
export class FrameCache {
  private frames = new Map<number, FrameSource>();
  private blobs = new Map<number, Blob>();
  private decoding = new Set<number>();
  private fetching = new Set<number>();
  private attempts = new Map<number, number>();
  private listeners = new Set<(i: number) => void>();
  private critical: number[] = [];
  private wanted: number[] = [];
  private focusIndex = 0;
  /** Frames whose bytes have been downloaded at least once (so they are in the HTTP cache). */
  private warmed = new Set<number>();
  private pinned: Set<number>;
  /** Evenly spaced frames kept decoded around the whole loop (mobile), so a fast swipe always has a close frame to show. */
  private skeleton = new Set<number>();
  private disposed = false;
  private paused = false;

  constructor(
    private baseUrl: string,
    readonly manifest: FrameManifest,
    private opts: FrameCacheOptions,
  ) {
    this.pinned = opts.loop ? new Set<number>() : new Set([0, manifest.total - 1]);
  }

  get total() { return this.manifest.total; }
  private wrapIdx(i: number) { const n = this.manifest.total; return this.opts.loop ? ((i % n) + n) % n : i; }
  /** Distance between two frame indices (circular for loops). */
  private dist(a: number, b: number) {
    const d = Math.abs(a - b);
    return this.opts.loop ? Math.min(d, this.manifest.total - d) : d;
  }
  setConcurrency(n: number) { this.opts = { ...this.opts, concurrency: n }; this.pump(); }
  /** Stop all loading and drop everything but the pinned frames (frees memory). Resumes on the next focus(). */
  trim() {
    this.paused = true;
    this.critical = []; this.wanted = [];
    for (const [i, f] of this.frames) if (!this.pinned.has(i)) { if ('close' in f) f.close(); this.frames.delete(i); }
    for (const i of this.blobs.keys()) if (!this.pinned.has(i)) this.blobs.delete(i);
  }
  get(i: number): FrameSource | undefined { return this.frames.get(i); }
  has(i: number) { return this.frames.has(i); }
  hasFailed(i: number) { return (this.attempts.get(i) ?? 0) >= MAX_ATTEMPTS && !this.frames.has(i); }
  get decodedCount() { return this.frames.size; }
  onFrame(cb: (i: number) => void) { this.listeners.add(cb); return () => { this.listeners.delete(cb); }; }

  /** Load these frames first and exempt them from eviction until released. */
  setCritical(indices: number[]) { this.critical = indices; this.pump(); }
  releaseCritical() { this.critical = []; }
  /** Keep these frames decoded (outside the moving window's budget); loaded after the window around the playhead. */
  setSkeleton(indices: number[]) { this.skeleton = new Set(indices); this.pump(); }
  private needsSkeleton(i: number) { return this.skeleton.has(i) && !this.frames.has(i); }

  /** Resolves true when every index is decoded, false on timeout/failure. */
  whenLoaded(indices: number[], timeoutMs: number): Promise<boolean> {
    const done = () => indices.every((i) => this.frames.has(i));
    const dead = () => indices.some((i) => this.hasFailed(i));
    if (done()) return Promise.resolve(true);
    return new Promise((resolve) => {
      const finish = (v: boolean) => { off(); clearTimeout(t); resolve(v); };
      const off = this.onFrame(() => { if (done()) finish(true); else if (dead()) finish(false); });
      const t = setTimeout(() => finish(done()), timeoutMs);
    });
  }

  /**
   * Re-centre the prefetch window. Cheap; call when the target frame changes.
   * `stride` > 1 (fast drags) spaces the frames ahead so the decode budget goes to the frames that will
   * actually be shown: at speed the screen skips frames, so decoding every one ahead only falls behind.
   */
  focus(index: number, direction: 1 | -1 = 1, stride = 1) {
    this.paused = false;
    index = this.wrapIdx(index);
    this.focusIndex = index;
    stride = Math.max(1, Math.round(stride));
    const { ahead, behind } = this.opts;
    const n = this.manifest.total;
    const w: number[] = [index];
    // The nearest few frames ahead are always wanted at full density, so slowing down never shows a gap.
    const dense = stride > 1 ? Math.min(ahead, stride + 1) : 0;
    for (let k = 1; k <= dense; k++) w.push(this.wrapIdx(index + direction * k));
    for (let k = 1; k <= Math.max(ahead, behind); k++) {
      if (k <= ahead) w.push(this.wrapIdx(index + direction * k * stride));
      if (k <= behind) w.push(this.wrapIdx(index - direction * k));
    }
    this.wanted = [...new Set(w)].filter((i) => i >= 0 && i < n);
    this.pump();
  }

  /** Undo dispose() when the owner mounts again (React StrictMode runs mount → cleanup → mount in dev). */
  revive() {
    if (!this.disposed) return;
    this.disposed = false;
    this.paused = false;
    this.pump();
  }

  dispose() {
    this.disposed = true;
    this.blobs.clear();
    this.frames.forEach((f) => 'close' in f && f.close());
    this.frames.clear();
    this.listeners.clear();
  }

  /** Frames to decode next, nearest the playhead first. */
  private nextToDecode(): number | undefined {
    const ok = (i: number) => !this.frames.has(i) && !this.decoding.has(i) && (this.attempts.get(i) ?? 0) < MAX_ATTEMPTS;
    for (const i of this.critical) if (ok(i)) return i;
    for (const i of this.wanted) if (ok(i)) return i;
    for (const i of this.skeleton) if (ok(i) && this.blobs.has(i)) return i;
    return undefined;
  }

  /** Frames whose compressed bytes should be fetched ahead of time (beyond the decoded window). */
  private nextToFetch(): number | undefined {
    const n = this.manifest.total;
    const ok = (i: number) => i >= 0 && i < n && !this.blobs.has(i) && !this.fetching.has(i) && !this.frames.has(i) && (this.attempts.get(i) ?? 0) < MAX_ATTEMPTS;
    for (const i of this.critical) if (ok(i)) return i;
    for (const i of this.wanted) if (ok(i)) return i;
    for (const i of this.skeleton) if (ok(i)) return i;
    const dir = this.wanted.length > 1 ? Math.sign(this.wanted[1] - this.wanted[0]) || 1 : 1;
    const { blobAhead, blobBehind } = this.opts;
    for (let k = 1; k <= Math.max(blobAhead, blobBehind); k++) {
      const a = this.wrapIdx(this.focusIndex + dir * k), b = this.wrapIdx(this.focusIndex - dir * k);
      if (k <= blobAhead && ok(a)) return a;
      if (k <= blobBehind && ok(b)) return b;
    }
    // Background warm-up: every other frame once, nearest first, into the HTTP cache.
    if (this.opts.warmAll) {
      const cold = (i: number) => ok(i) && !this.warmed.has(i);
      for (let k = 1; k < n; k++) {
        const a = this.wrapIdx(this.focusIndex + dir * k), b = this.wrapIdx(this.focusIndex - dir * k);
        if (cold(a)) return a;
        if (cold(b)) return b;
      }
    }
    return undefined;
  }

  /** Inside the byte window around the playhead (bytes outside it are left to the HTTP cache). */
  private inBlobWindow(i: number) {
    if (this.critical.includes(i) || this.wanted.includes(i) || this.pinned.has(i) || this.needsSkeleton(i)) return true;
    return this.dist(i, this.focusIndex) <= Math.max(this.opts.blobAhead, this.opts.blobBehind);
  }

  private pump() {
    if (this.disposed || this.paused) return;
    // Network: keep the pipe full, priority = decode window, then the byte buffer beyond it.
    while (this.fetching.size < this.opts.concurrency) {
      const i = this.nextToFetch();
      if (i === undefined) break;
      this.fetchBlob(i);
    }
    // CPU: decode what the playhead needs from bytes already in memory.
    while (this.decoding.size < this.opts.decodeConcurrency) {
      const i = this.nextToDecode();
      if (i === undefined) break;
      const blob = this.blobs.get(i);
      if (!blob) break; // bytes not here yet; fetchBlob will pump again on arrival
      this.decode(i, blob);
    }
  }

  private fetchBlob(i: number) {
    this.fetching.add(i);
    const url = this.baseUrl + this.manifest.frames[i].path;
    fetch(url)
      .then((res) => { if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`); return res.blob(); })
      .then((blob) => {
        if (this.disposed) return;
        this.warmed.add(i);
        if (!this.inBlobWindow(i)) return; // warm-up fetch: now in the HTTP cache, don't hold the bytes
        this.blobs.set(i, blob);
        this.evictBlobs();
      })
      .catch(() => {
        const n = (this.attempts.get(i) ?? 0) + 1;
        this.attempts.set(i, n);
        if (n >= MAX_ATTEMPTS) this.listeners.forEach((l) => l(i));
        else setTimeout(() => this.pump(), 300 * n);
      })
      .finally(() => { this.fetching.delete(i); this.pump(); });
  }

  private decode(i: number, blob: Blob) {
    this.decoding.add(i);
    this.toSource(blob)
      .then((src) => {
        if (this.disposed) { if ('close' in src) src.close(); return; }
        this.frames.set(i, src);
        this.evict();
        this.listeners.forEach((l) => l(i));
      })
      .catch(() => {
        this.blobs.delete(i); // corrupt bytes: refetch
        const n = (this.attempts.get(i) ?? 0) + 1;
        this.attempts.set(i, n);
        if (n >= MAX_ATTEMPTS) this.listeners.forEach((l) => l(i));
      })
      .finally(() => { this.decoding.delete(i); this.pump(); });
  }

  private toSource(blob: Blob): Promise<FrameSource> {
    if (this.opts.offThreadDecode && typeof Worker === 'function' && typeof createImageBitmap === 'function') {
      const p = decodePool();
      if (!p.broken) return p.decode(blob).catch(() => createImageBitmap(blob));
    }
    if (typeof createImageBitmap === 'function') return createImageBitmap(blob);
    return new Promise<FrameSource>((resolve, reject) => {
      const img = new Image();
      const u = URL.createObjectURL(blob);
      img.onload = () => { URL.revokeObjectURL(u); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(u); reject(new Error('decode failed')); };
      img.src = u;
    });
  }

  /** Nearest decoded frame to `index` (used while the exact one is still decoding). */
  nearest(index: number): number {
    let best = -1, bd = Infinity;
    for (const i of this.frames.keys()) { const d = this.dist(i, index); if (d < bd) { bd = d; best = i; } }
    return best;
  }

  private evictBlobs() {
    const max = this.opts.blobAhead + this.opts.blobBehind + this.opts.maxDecoded + this.critical.length + 8;
    while (this.blobs.size > max) {
      let far = -1, farD = -1;
      for (const i of this.blobs.keys()) {
        if (this.pinned.has(i) || this.needsSkeleton(i)) continue;
        const d = this.dist(i, this.focusIndex);
        if (d > farD) { farD = d; far = i; }
      }
      if (far < 0) break;
      this.blobs.delete(far);
    }
  }

  private evict() {
    const protectedSet = new Set(this.critical);
    let skel = 0;
    for (const i of this.skeleton) if (this.frames.has(i)) skel++;
    while (this.frames.size - skel > this.opts.maxDecoded) {
      let far = -1, farD = -1;
      for (const i of this.frames.keys()) {
        if (this.pinned.has(i) || protectedSet.has(i) || this.skeleton.has(i)) continue;
        const d = this.dist(i, this.focusIndex);
        if (d > farD) { farD = d; far = i; }
      }
      if (far < 0) break;
      const f = this.frames.get(far)!;
      if ('close' in f) f.close();
      this.frames.delete(far);
    }
  }
}

export function isConstrainedDevice() {
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return matchMedia('(pointer: coarse)').matches || (mem !== undefined && mem <= 4);
}

/** Touch device running WebKit: every iPhone/iPad browser, and Safari. */
export function isTouchWebKit() {
  const ua = navigator.userAgent;
  const webkit = /AppleWebKit/.test(ua) && !/Chrome\/|Chromium|Edg\/|Android/.test(ua);
  const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;
  return webkit && touch;
}

/** The visitor asked to save data, or the connection is slow: only fetch what is near the playhead. */
export function prefersLowData() {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !!c && (c.saveData === true || /(^|-)(2g|3g)$/.test(c.effectiveType ?? ''));
}

export function createFrameCache(manifest: FrameManifest = frameManifest) {
  const constrained = isConstrainedDevice();
  const warmAll = !prefersLowData();
  const opts: FrameCacheOptions = constrained
    ? { concurrency: 5, ahead: 18, behind: 8, maxDecoded: 40, blobAhead: 80, blobBehind: 30, decodeConcurrency: 2, warmAll }
    : { concurrency: 8, ahead: 36, behind: 16, maxDecoded: 64, blobAhead: 240, blobBehind: 240, decodeConcurrency: 4, warmAll };
  return { cache: new FrameCache(import.meta.env.BASE_URL, manifest, opts), constrained };
}

/** Cache for the 360° turntable: looping, bounded decoded window and bounded byte buffer (frames are ~1.1 MB each). */
export function createRotationCache(manifest: FrameManifest = rotationManifest) {
  const constrained = isConstrainedDevice();
  const warmAll = !prefersLowData();
  const opts: FrameCacheOptions = constrained
    ? { concurrency: 4, ahead: 16, behind: 8, maxDecoded: 30, blobAhead: 24, blobBehind: 24, decodeConcurrency: 3, loop: true, warmAll, offThreadDecode: isTouchWebKit() }
    : { concurrency: 6, ahead: 30, behind: 12, maxDecoded: 56, blobAhead: 70, blobBehind: 70, decodeConcurrency: 4, loop: true, warmAll };
  return { cache: new FrameCache(import.meta.env.BASE_URL, manifest, opts), constrained };
}

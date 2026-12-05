import { useEffect, useRef, useState } from 'react';
import type { FrameCache } from '../../utils/frameCache';
import { LOADER_FRAME_HEIGHT, LOADER_FRAME_WIDTH, playLoaderFallback } from './loaderFallback';

interface Props {
  cache: FrameCache;
  criticalFrames: number[];
  /** Called once the video has ended (or failed) AND essential frames are decoded (or the safety timeout hit). */
  onReady: () => void;
}

const VIDEO_SRC = `${import.meta.env.BASE_URL}assets/loading/veltron-loading.mp4`;
const VIDEO_MAX_MS = 9000;   // video should take 5 s; never wait longer for it
const ASSET_MAX_MS = 20000;  // never trap the visitor on the loader
const FADE_MS = 1100;
/** Video is ready to play but still hasn't started this long after: treat autoplay as blocked. */
const AUTOPLAY_WATCHDOG_MS = 1200;

type FsVideo = HTMLVideoElement & { webkitDisplayingFullscreen?: boolean; webkitExitFullscreen?: () => void };

/** The V emblem video is the whole loading UI: no bar, percentage, spinner or text. */
export function LoadingScreen({ cache, criticalFrames, onReady }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  /** Autoplay was refused: the same animation plays from frames on a canvas instead. */
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const v = videoRef.current as FsVideo;
    let videoDone = false, assetsDone = false, fired = false, playing = false;
    let stopFallback: (() => void) | undefined;
    let watchdog: ReturnType<typeof setTimeout> | undefined;
    setFallback(false);
    // Diagnostic only (?debug): mirror the loader state into the tab title so it can be read from outside the page.
    const debug = new URLSearchParams(location.search).has('debug');
    const trace = (state: string) => { if (debug) document.title = `[loader] ${state}`; };
    trace('starting');

    const tryFinish = () => {
      if (fired || !videoDone || !assetsDone) return;
      fired = true;
      onReady();                       // canvas paints frame 1 underneath first…
      requestAnimationFrame(() => requestAnimationFrame(() => {
        setLeaving(true);              // …then the black overlay fades away
        setTimeout(() => setGone(true), FADE_MS + 100);
      }));
    };

    // Essential assets: first frames, last frame, fonts.
    cache.setCritical(criticalFrames);
    const fonts = (document.fonts?.ready ?? Promise.resolve()).catch(() => undefined);
    Promise.all([cache.whenLoaded(criticalFrames, ASSET_MAX_MS), fonts]).then(() => { assetsDone = true; tryFinish(); });

    // Video: muted + inline + no controls, set as properties AND attributes (engines differ in which they read).
    v.muted = true;
    v.defaultMuted = true;
    v.controls = false;
    v.removeAttribute('controls');
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.setAttribute('x5-playsinline', '');
    v.setAttribute('x-webkit-airplay', 'deny');

    const done = () => {
      if (videoDone) return;
      videoDone = true; clearTimeout(watchdog);
      trace(stopFallback ? 'fallback finished' : playing ? `video finished at ${v.currentTime.toFixed(2)}s` : 'finished without animation');
      tryFinish();
    };

    // Autoplay refused (or the video can't be played): run the frame animation on the canvas instead.
    const startFallback = (why: string) => {
      if (videoDone || playing || stopFallback || !canvasRef.current) return;
      trace(`fallback playing (${why})`);
      clearTimeout(videoTimer); clearTimeout(watchdog);
      v.pause();
      setFallback(true);
      stopFallback = playLoaderFallback(canvasRef.current, done);
    };

    const onPlaying = () => { playing = true; clearTimeout(watchdog); trace('video playing'); };
    const onError = () => { if (!playing) startFallback('video error'); else done(); };
    // Some engines neither play nor reject: if it's ready to play and still paused, call it blocked.
    const armWatchdog = () => {
      if (playing || stopFallback) return;
      clearTimeout(watchdog);
      watchdog = setTimeout(() => { if (!playing && v.paused) startFallback('autoplay stalled'); }, AUTOPLAY_WATCHDOG_MS);
    };

    // Never let the loader go fullscreen or picture-in-picture.
    const exitFullscreen = () => {
      if (v.webkitDisplayingFullscreen) v.webkitExitFullscreen?.();
      if (document.fullscreenElement === v) document.exitFullscreen?.().catch(() => undefined);
    };
    const exitPip = () => { if (document.pictureInPictureElement === v) document.exitPictureInPicture?.().catch(() => undefined); };

    v.addEventListener('ended', done);
    v.addEventListener('error', onError);
    v.addEventListener('playing', onPlaying);
    v.addEventListener('canplay', armWatchdog);
    v.addEventListener('webkitbeginfullscreen', exitFullscreen);
    v.addEventListener('enterpictureinpicture', exitPip);
    document.addEventListener('fullscreenchange', exitFullscreen);
    document.addEventListener('webkitfullscreenchange', exitFullscreen);

    // Diagnostic only (?debug&loaderfallback): behave as if autoplay were blocked.
    const q = new URLSearchParams(location.search);
    const forceFallback = q.has('debug') && q.has('loaderfallback');

    const videoTimer = setTimeout(done, VIDEO_MAX_MS);
    const hardTimer = setTimeout(() => { videoDone = true; assetsDone = true; tryFinish(); }, ASSET_MAX_MS + 2000);

    if (forceFallback) {
      v.pause();
      startFallback('forced');
    } else {
      let p: Promise<void> | undefined;
      try { p = v.play(); } catch (e) { p = Promise.reject(e); }
      if (p) p.catch((e: unknown) => startFallback(`play() rejected: ${(e as Error)?.name ?? 'unknown'}`));
      if (v.readyState >= 3) armWatchdog();
    }

    return () => {
      stopFallback?.();
      v.removeEventListener('ended', done);
      v.removeEventListener('error', onError);
      v.removeEventListener('playing', onPlaying);
      v.removeEventListener('canplay', armWatchdog);
      v.removeEventListener('webkitbeginfullscreen', exitFullscreen);
      v.removeEventListener('enterpictureinpicture', exitPip);
      document.removeEventListener('fullscreenchange', exitFullscreen);
      document.removeEventListener('webkitfullscreenchange', exitFullscreen);
      clearTimeout(videoTimer); clearTimeout(hardTimer); clearTimeout(watchdog);
    };
  }, [cache, criticalFrames, onReady]);

  if (gone) return null;
  return (
    <div className={`loader${leaving ? ' is-leaving' : ''}`} aria-hidden="true">
      <svg width="0" height="0" style={{ position: 'absolute' }} focusable="false">
        <defs>
          <filter id="veltron-true-black" colorInterpolationFilters="sRGB">
            <feComponentTransfer>
              <feFuncR type="linear" slope="1.045" intercept="-0.045" />
              <feFuncG type="linear" slope="1.045" intercept="-0.045" />
              <feFuncB type="linear" slope="1.045" intercept="-0.045" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>
      <video
        ref={videoRef}
        className="loader-video"
        src={VIDEO_SRC}
        hidden={fallback}
        muted
        playsInline
        autoPlay
        preload="auto"
        controls={false}
        disablePictureInPicture
        disableRemotePlayback
        controlsList="nodownload nofullscreen noremoteplayback noplaybackrate"
        tabIndex={-1}
      />
      <canvas
        ref={canvasRef}
        className="loader-video loader-canvas"
        width={LOADER_FRAME_WIDTH}
        height={LOADER_FRAME_HEIGHT}
        hidden={!fallback}
      />
    </div>
  );
}

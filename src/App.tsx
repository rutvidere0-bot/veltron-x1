import { useCallback, useEffect, useMemo, useState } from 'react';
import { CinematicEntrance } from './components/CinematicEntrance/CinematicEntrance';
import { LoadingScreen } from './components/LoadingScreen/LoadingScreen';
import { Navigation } from './components/Navigation/Navigation';
import { Performance } from './components/Sections/Performance';
import { Engineering } from './components/Sections/Engineering';
import { Interior } from './components/Sections/Interior';
import { Technology } from './components/Sections/Technology';
import { Specifications } from './components/Sections/Specifications';
import { About } from './components/Sections/About';
import { Enquiry } from './components/Sections/Enquiry';
import { SiteFooter } from './components/SiteFooter/SiteFooter';
import { useReveal } from './utils/useReveal';
import { createFrameCache, createRotationCache } from './utils/frameCache';
import { prefersReducedMotion, setStage } from './utils/motion';
import { scrollToHero } from './utils/scroll';

export default function App() {
  const reduced = useMemo(prefersReducedMotion, []);
  const { cache, constrained } = useMemo(() => createFrameCache(), []);
  const { cache: rotation } = useMemo(() => createRotationCache(), []);
  const [ready, setReady] = useState(false);
  useReveal();

  // Essential frames: the opening run (enough buffer for the first scroll) plus the final frame.
  const critical = useMemo(() => {
    const n = constrained ? 24 : 32;
    return reduced ? [cache.total - 1] : [...Array.from({ length: n }, (_, i) => i), cache.total - 1];
  }, [cache, constrained, reduced]);

  useEffect(() => {
    cache.revive(); rotation.revive();
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    setStage(reduced ? 'hero' : 'loading');
    return () => { cache.dispose(); rotation.dispose(); };
  }, [cache, rotation, reduced]);

  // Test/diagnostic hook, only with ?debug in the URL.
  useEffect(() => {
    if (new URLSearchParams(location.search).has('debug')) (window as unknown as { __veltron: unknown; __rot: unknown }).__veltron = cache;
    if (new URLSearchParams(location.search).has('debug')) (window as unknown as { __rot: unknown }).__rot = rotation;
  }, [cache, rotation]);

  useEffect(() => { document.documentElement.dataset.ready = ready ? 'true' : 'false'; }, [ready]);

  const onReady = useCallback(() => { cache.releaseCritical(); setReady(true); }, [cache]);

  // Reduced motion: no loader video, no scrubbed intro; go straight to the hero frame.
  useEffect(() => {
    if (!reduced) return;
    cache.setCritical(critical);
    cache.whenLoaded(critical, 15000).then(() => onReady());
  }, [reduced, cache, critical, onReady]);

  return (
    <>
      <a className="skip-link" href="#overview" onClick={(e) => { e.preventDefault(); scrollToHero(false); }}>Skip intro</a>
      <Navigation />
      <main>
        <CinematicEntrance cache={cache} rotation={rotation} active={ready} />
        <Performance />
        <Engineering />
        <Interior />
        <Technology />
        <Specifications />
        <About />
        <Enquiry />
      </main>
      <SiteFooter />
      {/* Stays mounted until it has faded itself out. */}
      {!reduced && <LoadingScreen cache={cache} criticalFrames={critical} onReady={onReady} />}
    </>
  );
}


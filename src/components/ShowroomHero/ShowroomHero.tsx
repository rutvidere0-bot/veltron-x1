import { forwardRef } from 'react';
import { FrameSequence, type FrameSequenceHandle } from '../FrameSequence/FrameSequence';
import { RadialGlowButton } from '../RadialGlowButton/RadialGlowButton';
import { Tagline } from '../Tagline/Tagline';
import { Showroom360 } from '../Showroom360/Showroom360';
import type { FrameCache } from '../../utils/frameCache';

interface Props { cache: FrameCache; rotation: FrameCache; ready: boolean; reduced: boolean }

/**
 * Independent showroom stage. Today it hosts the Starting-sequence canvas and
 * the hero copy. Phase 2 replaces <FrameSequence/> with the 360° rotation
 * renderer and fills the reserved slots below; the entrance wrapper is untouched.
 */
export const ShowroomHero = forwardRef<FrameSequenceHandle, Props>(({ cache, rotation, ready, reduced }, ref) => (
  <div className="showroom">
    <div className="stage-shift">
      <FrameSequence
        ref={ref}
        cache={cache}
        className="stage-canvas"
        label="VELTRON X1 cinematic entrance: the VELTRON wordmark opens into a Titanium Silver hypercar in a black marble showroom lit by vertical red light."
      />
      <div className="frame-fade" aria-hidden="true" />
      <div className="frame-box"><Tagline ready={ready} skip={reduced} /></div>
      <Showroom360 cache={rotation} />
    </div>

    <div className="hero-copy">
      <h1 className="hero-title">VELTRON X1</h1>
      <p className="hero-tagline">Beyond the Limits</p>
      <p className="hero-lede">1,250 horsepower. Electrified precision. Uncompromising design.</p>
      <div className="hero-actions">
        <RadialGlowButton href="#enquire">Enquire to Purchase</RadialGlowButton>
        <RadialGlowButton href="#performance" variant="ghost">Discover Performance</RadialGlowButton>
      </div>
    </div>

    <div className="scroll-hint" aria-hidden="true">
      <span>Scroll</span>
      <i />
    </div>
  </div>
));
ShowroomHero.displayName = 'ShowroomHero';

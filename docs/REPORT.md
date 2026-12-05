# Phase 1 report

## Asset verification
- 9/9 archives received; 58+27+29+46+22+17+16+16+9 = 240 files.
- frame_0001.png … frame_0240.png, contiguous, no duplicates by name or by content (MD5).
- All frames valid PNG, 1280×720, 8-bit RGB (16:9). Total 164.7 MB (avg 0.69 MB). Not 4K.
- First frame: VELTRON wordmark + tagline on black. Final frame: full showroom. Frames are byte-identical to the ZIP contents (copied, not re-encoded).
- Video: 1280×720 H.264, 24 fps, 5.0 s, with an unused AAC track. Encoded black ≈ #050707, so the video box edge is feathered into #000 with a CSS mask (video untouched).

## Tests run (headless Chromium 'Playwright', emulated devices, real MP4 + real PNGs)
Devices: 320×568, iPhone 14, 430×932, Pixel 7, iPhone 14 landscape, iPad Mini-size 820×1180, 1440×900 @2x, 1920×1080.
- Loader plays, V forms, no controls/bar/text; ready at ≈5.2 s on all devices; no console errors.
- No horizontal overflow on any device.
- Each stage captured (see docs/previews/).
- Frame correctness: the canvas content was matched against all 240 source frames after jumps, touch swipes (CDP touch gestures), reverse swipes and 25 random flings. Shown frame equalled the expected frame (±0) at every checkpoint, on phone and laptop.
- Stopping scrolling: canvas stable. Reverse scroll reverses.
- Rapid scrolling on emulated phone: 616 frames, p95 16.8 ms, 0 frames over 33 ms.
- Resize and rotation: canvas backing store re-sized, correct frame kept, no overflow.
- Failure handling: a blocked mid frame and a 404 on a critical frame did not stall the loader (ready at 5.2 s) or blank the canvas; the last frame stayed.
- Slow network (≈8 Mbit/s): ready at 7.7 s with all critical frames decoded.
- Reduced motion: no loader, hero shown directly, nav visible. Skip link: keyboard-reachable, jumps to the hero.
- Production build succeeds.

## Not tested / limits
- **Real iPhone Safari and real Android devices: NOT tested.** Only Chromium emulation. Test on hardware before relying on the iOS behaviour (autoplay in Low Power Mode falls back to a short black hold; sticky pin is used instead of JS pinning to avoid iOS jitter).
- **Desktop timing is not proven.** The sandbox has 2 CPU cores and no GPU. At 1440×900 @2x, 33% of frames in the rapid-fling test exceeded 33 ms because the CPU rasteriser fills a 2560×1440 canvas. On a GPU this is normally cheap, but I have not measured it. Backing store is capped at 2560 px (2× the source) to limit cost.
- Source is 1280×720: on Retina/4K/phone screens it is upscaled (smoothing quality 'high'). No extra detail exists to recover; higher-resolution renders would be needed for true 4K sharpness.
- Memory: decoded frames bounded to 40 (touch/low-memory) or 64 (desktop) ≈ 150–240 MB of bitmaps. Not measured on a real phone.
- Fast flings can outrun the prefetch window on slow connections; the previous frame is held until the target arrives.
- Gooey typography and official logo not integrated (skipped per instruction).

## Deployment
Total ≈ 165 MB for Phase 1, 0.69 MB per file; Phase 2's 360° set will add more. Serve as static files with `Cache-Control: public, max-age=31536000, immutable` on /assets. Cloudflare Pages (free, 25 MiB per file, 20,000 files) fits per-file limits; check total size and bandwidth before Phase 2. GitHub Pages' 1 GB site cap is close once the 360° set is added. No assets need lossy compression for either. Verify current limits before choosing; nothing has been purchased or deployed.

---
# Phase 3 addendum (final website)

**Done:** handover "thud" fixed via scroll-to-frame time remap (`src/utils/timeline.ts`; camera zoom was a constant +2.07%/frame to frame 110 then ~+0.1%/frame, so playback eases into the join and out of it; works both directions, desktop and mobile). Full-bleed stage (edge-extended black marble/red light, car never cropped or stretched). Loader emblem measured at video end: ~150 px desktop, ~125 px tablet, ~100 px phone; background pulled to true black. GooeyTextReveal tagline with exact-glyph masking plate, scroll lock, 6.5 s fallback. Full content sections, nav, footer, honest enquiry form, SEO files, README.

**Tested:** emulated Chromium (software rendering): desktop 1440x900, iPad Mini, iPhone 14 portrait/landscape. Regression (frames, drag, hotspots, panel, click-vs-drag), no overflow, no console errors.

**Not tested:** real iPhone Safari, real Android, Firefox, desktop Safari, GPU frame rate.

**Placeholders:** spec figures in `src/content/specs.ts` are draft (only 1,250 hp supplied); `RadialGlowButton` is a stand-in; photographs are stills from the supplied frames; no interior photography.

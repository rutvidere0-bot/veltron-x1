# VELTRON X1 — complete website

React 19 · TypeScript · Vite · GSAP (ScrollTrigger, SplitText) · canvas frame sequences.
The enquiry form validates input but sends nothing and takes no payment (no backend is connected); see `src/components/Sections/Enquiry.tsx` to connect a form service.

## What is in the box
- `public/assets/starting/` 240 original PNG frames (1280×720), the scroll-controlled entrance.
- `public/assets/360/` 360 original PNG frames (1280×720), the interactive showroom.
- `public/assets/loading/veltron-loading.mp4` the V-emblem loader video.
- `src/` all editable source. `dist/` the production build (rebuild with `npm run build`).
- No frame is resized, re-encoded or compressed anywhere in the pipeline. `npm run build` first runs `scripts/build-manifest.mjs`, which fails if any frame is missing, out of order, duplicated, not a PNG or not 1280×720.

## Run it on your MacBook
1. Install Node.js 20 or newer from <https://nodejs.org> (LTS). Check with `node -v`.
2. Unzip the project, open Terminal in the folder:
   ```bash
   cd veltron-x1
   npm install
   npm run dev          # development server, http://localhost:5173
   ```
3. To test the production build (recommended for judging smoothness):
   ```bash
   npm run build
   npm run preview      # http://localhost:4173
   ```
   Or open `dist/` with any static server, e.g. `npx serve dist`. Opening `dist/index.html` by double-click will not work (browsers block module scripts and video from `file://`).

## Free hosting (nothing is purchased by this project)
The build is a plain static folder with relative paths, so it works from the root or from a sub-path.
The site is about 560 MB because of the original frames, so check each host's limits.
- **Cloudflare Pages (free)**: 25 MiB per file (largest frame is well under that), 20,000 files per site, no fixed total size cap. Dashboard → Workers & Pages → Create → Pages → "Upload assets" and drop the `dist` folder (or connect a Git repo with build command `npm run build`, output `dist`).
- **GitHub Pages (free)**: recommended site size ≤ 1 GB. Push the repo (frames included; use plain git, files are under 100 MB each) and publish `dist/` via a GitHub Action or the `gh-pages` branch.
- **Netlify / Vercel (free tiers)**: check current bandwidth and size limits before choosing; a ~560 MB site uses a lot of bandwidth per visitor.
Set the domain once confirmed so canonical URL, Open Graph URL/image and sitemap are emitted:
```bash
SITE_URL=https://your-domain.com npm run build
```

## Editing the site later (content, specs, styling, animation are separated)
| Want to change | Edit |
|---|---|
| Nav labels, disclaimers, which stills are used | `src/content/site.ts` |
| **All figures, specs, copy for every section, driving modes, 360° panel specs** | `src/content/specs.ts` |
| Component names/blurbs in the 360° panels | `src/data/components.ts` |
| Hotspot positions (precomputed per frame) | `src/data/hotspots.json` |
| Colours, type, spacing | `src/styles/global.css` (`:root`), `showroom.css`, `sections.css` |
| Scroll→frame speed curve (the lettering→car handover) | `src/utils/timeline.ts` |
| Tagline reveal | `src/components/Tagline/`, `GooeyTextReveal/` |
| Buttons | `src/components/RadialGlowButton/` |
| SEO tags, structured data | `index.html`, `scripts/seo.mjs`, `vite.config.ts` |

## Things that are placeholders (please replace)
1. **RadialGlowButton.** The original source was not supplied; `src/components/RadialGlowButton/RadialGlowButton.tsx` is a stand-in with the same name and a conventional API (props: `href`, `onClick`, `type`, `variant` solid|ghost). Replace the file with your original, keeping the export name.
2. **Driving-mode descriptions** in `src/content/specs.ts` (`MODES`) are one-line placeholders; only the mode names were supplied.
3. **Emblem/favicon** are a crop of the V from your loader video; replace `public/assets/brand/veltron-emblem.png`, `public/favicon.png` if you have the official files.
4. **Tagline glyph layer** `public/assets/brand/tagline-glyphs.png` is lifted from the pixels of Starting frame 1 (`npm run tagline` regenerates it).
5. **Photographs** supplied: `public/assets/engine/engine.png`, `interior/interior.png`, `engineering/rear-wing.png`, `engineering/wheel-brake.png` (original pixels). Alt text is in `src/content/site.ts`.

## How the main pieces work
- **Loader → wordmark → tagline → entrance → showroom.** The V video plays at ~150 px (desktop) / ~100 px (phones). Frame 1 (wordmark) appears; a black plate hides the baked tagline while `GooeyTextReveal` animates the identical glyph pixels, then plate and layer are removed together. Scrolling is locked until then, with a 6.5 s safety fallback.
- **Handover fix.** Measured camera zoom is a constant +2.07 %/frame up to frame 110, then +0.1–0.3 %/frame, i.e. a hard stop. `src/utils/timeline.ts` eases frames-per-scroll down into frame 110 and back up after it so on-screen speed is continuous. It is a pure function of scroll progress, so it behaves the same in both directions.
- **Full-screen stage.** The 16:9 frame is always drawn whole (never cropped or stretched). Where the screen is taller/wider, the frame's own outermost pixels are extended outward and faded (`FrameSequence.tsx`, `.frame-fade`), so the wall, red light and floor run to the screen edges.
- **360° showroom.** Drag/swipe rotation (no auto-rotate), hotspots hidden until hover (desktop) or tap (touch), Liquid Glass panel (drawer / bottom sheet), vertical swipe still scrolls the page on touch.
- **Accessibility.** Skip link, keyboard rotation (arrow keys), focus-visible hotspots, panel `Esc`, reduced-motion path, semantic landmarks, one `h1`.

## Scripts
`npm run dev` · `npm run build` · `npm run preview` · `npm run manifest` · `npm run tagline`

## Testing status (see docs/REPORT.md)
Tested in emulated Chromium (desktop 1440, iPad Mini, iPhone 14, iPhone 14 landscape), software-rendered. **Not tested:** real iPhone Safari, real Android Chrome, Firefox, desktop Safari, GPU frame-rate. Treat smoothness on real devices as unverified until you try it.

## Animation frames (included)
All 600 frames are in this package, extracted losslessly with FFmpeg at 24 fps and the original 1280×720 (8-bit RGB PNG, no resizing or recompression):
- `public/assets/starting/frame_0001.png` … `frame_0240.png` (entrance), from `01a49660-… 4.11.09 PM.mp4`.
- `public/assets/360/frame_0001.png` … `frame_0360.png` (360° showroom), from `VELTRON_X1_camera_orbit_animation_93633725-clean.mp4`.
The two source videos are kept in the project root. `npm run build` re-verifies every frame (count, order, PNG, size, no duplicates).

The loader video (`public/assets/loading/veltron-loading.mp4`) autoplays muted and inline with no controls. If a browser blocks autoplay, the same animation plays from `public/assets/loading/frames/` (120 frames) on a canvas, so no play button ever appears. Add `?debug&loaderfallback` to the URL to preview that path.

See `DEPLOY.md` for build and hosting steps.

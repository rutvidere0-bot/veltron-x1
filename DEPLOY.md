# VELTRON X1: build and deployment

This package contains the finished website. Nothing has been deployed.

## What is inside
| Path | Contents |
|---|---|
| `src/`, `index.html`, `scripts/` | Complete editable source (React 19, TypeScript, Vite, GSAP) |
| `public/assets/starting/` | 240 entrance frames, original 1280×720 PNG |
| `public/assets/360/` | 360 showroom frames, original 1280×720 PNG |
| `public/assets/loading/` | Loader video + 120-frame autoplay fallback |
| `public/assets/engine`, `interior`, `engineering`, `brand` | Photographs and brand images |
| `package.json`, `package-lock.json` | Dependency manifest (exact versions locked) |
| `vite.config.ts`, `tsconfig.json` | Configuration |
| `dist/` | Ready-to-host production build (static files, about 510 MB) |
| `*.mp4` in the root | The two source animation videos the frames were extracted from |
| `docs/` | Test report and preview screenshots |

`node_modules/` is not included; `npm install` recreates it from the lockfile.

## 1. Run it locally
Requires Node.js 20 or newer (<https://nodejs.org>, LTS). Check with `node -v`.
```bash
cd VELTRON-X1-Final
npm install
npm run dev        # http://localhost:5173, for editing
```
Test the production build exactly as it will be served:
```bash
npm run build      # verifies all 600 frames, then writes dist/
npm run preview    # http://localhost:4173
```
`dist/` cannot be opened by double-clicking `index.html`; browsers block module scripts and video from `file://`. Use `npm run preview` or any static server (for example `npx serve dist`).

## 2. Set the domain (once it is confirmed)
```bash
SITE_URL=https://your-domain.com npm run build
```
This adds the canonical URL, Open Graph URL/image and `sitemap.xml`. Without it the build is still complete, only those tags are left out.

## 3. Host it (static site)
Upload the contents of `dist/`. Every path is relative, so it works from a domain root or a sub-folder. No server code, database or environment secrets are needed.

The site is about 510 MB in total because of the original-quality frames (largest single file about 1.5 MB). Check each host's current limits before choosing:
- **Cloudflare Pages**: Workers & Pages → Create → Pages → Upload assets → drop the `dist` folder. Or connect a Git repository with build command `npm run build` and output directory `dist`. Per-file and file-count limits suit this site.
- **Netlify**: drag `dist/` onto the Deploys page, or connect Git with the same build command and output folder. Check bandwidth on the free tier.
- **Vercel**: import the repository, framework preset Vite, output `dist`. Check bandwidth on the free tier.
- **GitHub Pages**: publish `dist/` with a GitHub Action or a `gh-pages` branch. The recommended size is at most 1 GB.

Recommended caching on your host: `Cache-Control: public, max-age=31536000, immutable` for `/assets/*`.

## 4. Before going live
- Test on real devices: iPhone Safari, Android Chrome, desktop Safari and Firefox. Only Chromium (desktop and phone emulation) has been tested so far.
- The enquiry form validates input but sends nothing; connect a form service in `src/components/Sections/Enquiry.tsx`.
- Placeholders listed in `README.md` (spec figures, `RadialGlowButton`, driving-mode text, emblem files) should be replaced with final content.

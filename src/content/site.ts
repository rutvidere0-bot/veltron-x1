/**
 * Site-wide copy. Edit here; no component needs to change.
 * The VELTRON X1 is a fictional concept vehicle. Keep the disclaimers.
 */
export const SITE = {
  name: 'VELTRON',
  product: 'VELTRON X1',
  tagline: 'Beyond the Limits',
  concept: 'VELTRON X1 is a portfolio project. Performance figures are targets. No vehicles are sold and no payments are taken on this website.',
  copyright: `© ${new Date().getFullYear()} VELTRON X1. Portfolio project.`,
};

export const NAV = [
  { label: 'Overview', id: 'overview' },
  { label: 'Performance', id: 'performance' },
  { label: 'Engineering', id: 'engineering' },
  { label: 'Interior', id: 'interior' },
  { label: 'Technology', id: 'technology' },
  { label: 'Specifications', id: 'specifications' },
  { label: 'About', id: 'about' },
  { label: 'Enquire', id: 'enquire' },
] as const;

/** Still images taken from the supplied animation frames, shown at their native pixels. */
export const IMAGES = {
  front: { src: 'assets/starting/frame_0240.png', alt: 'VELTRON X1 hypercar in Titanium Silver, front three-quarter view in a black marble showroom with red lighting', w: 1280, h: 720 },
  side: { src: 'assets/360/frame_0091.png', alt: 'VELTRON X1 side profile showing the sculpted doors, side air intakes and Obsidian Black wheels with red brake calipers', w: 1280, h: 720 },
  rear: { src: 'assets/360/frame_0181.png', alt: 'VELTRON X1 rear view with the wide rear wing, continuous red taillight and vertical-finned rear diffuser', w: 1280, h: 720 },
  rearQuarter: { src: 'assets/360/frame_0226.png', alt: 'VELTRON X1 rear three-quarter view in the VELTRON black marble showroom', w: 1280, h: 720 },
  frontQuarter: { src: 'assets/360/frame_0320.png', alt: 'VELTRON X1 front three-quarter view showing the razor-thin LED headlights and front splitter', w: 1280, h: 720 },
  engine: { src: 'assets/engine/engine.png', alt: 'Cinematic view of the VELTRON X1 twin-turbo V8 hybrid engine bay with carbon-fibre covers, titanium pipework and red lighting', w: 1448, h: 1086 },
  interior: { src: 'assets/interior/interior.png', alt: 'VELTRON X1 interior with black Alcantara seats, carbon-fibre trim, red contrast stitching, digital instrument cluster and central touchscreen', w: 1448, h: 1086 },
  rearWing: { src: 'assets/engineering/rear-wing.png', alt: 'Rear three-quarter detail of the VELTRON X1 showing the carbon-fibre active rear wing, red taillight blade and vertical-finned rear diffuser', w: 1448, h: 1086 },
  wheel: { src: 'assets/engineering/wheel-brake.png', alt: 'Close-up of the VELTRON X1 forged wheel with carbon-ceramic brake disc and Velocity Red caliper', w: 1448, h: 1086 },
};

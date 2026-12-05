/**
 * Car component content. Names and blurbs live here; the engineering rows come from content/specs.ts (COMPONENT_SPECS).
 */
import { COMPONENT_POINTS } from '../content/specs';

export interface ComponentInfo {
  id: string;
  name: string;
  category: string;
  blurb: string;
  groups: { title?: string; items: string[] }[];
}

const BASE: Record<string, ComponentInfo> = {
  headlights: { id: 'headlights', name: 'Headlights', category: 'Lighting', blurb: 'A razor-thin white LED signature cut into the sharp front fascia.', groups: [] },
  wheels: { id: 'wheels', name: 'Wheels & Brakes', category: 'Chassis', blurb: 'Multi-spoke Obsidian Black wheels framing Velocity Red brake calipers.', groups: [] },
  doors: { id: 'doors', name: 'Doors', category: 'Body', blurb: 'Sculpted door surfaces flow into the side intake in one continuous Titanium Silver line.', groups: [] },
  intakes: { id: 'intakes', name: 'Side Air Intakes', category: 'Aerodynamics', blurb: 'Deep side apertures channel air along the flanks toward the rear haunches.', groups: [] },
  'rear-wing': { id: 'rear-wing', name: 'Rear Wing', category: 'Aerodynamics', blurb: 'A wide rear wing on twin uprights defines the tail of the X1.', groups: [] },
  taillights: { id: 'taillights', name: 'Taillights', category: 'Lighting', blurb: 'A continuous Velocity Red light signature spans the full width of the rear.', groups: [] },
  'front-splitter': { id: 'front-splitter', name: 'Front Splitter', category: 'Aerodynamics', blurb: 'A low, sharp splitter marks the leading edge of the nose.', groups: [] },
  'rear-diffuser': { id: 'rear-diffuser', name: 'Rear Diffuser', category: 'Aerodynamics', blurb: 'Vertical fins and a central red light shape the exit of the underbody.', groups: [] },
  roof: { id: 'roof', name: 'Roof', category: 'Body', blurb: 'A low, sweeping roofline sets the silhouette of the car.', groups: [] },
};

export const COMPONENTS: Record<string, ComponentInfo> = Object.fromEntries(
  Object.entries(BASE).map(([k, v]) => [k, { ...v, groups: COMPONENT_POINTS[k] ?? v.groups }]),
);

/**
 * VELTRON X1 content. Everything on the site that is copy or a figure lives in this file.
 * Performance figures are targets.
 */
export const DRAFT_NOTE = 'Performance figures are design targets.';

export interface Stat { id: string; label: string; value: number; decimals?: number; unit: string; note?: string }
export const STATS: Stat[] = [
  { id: 'power', label: 'Combined Power', value: 1250, unit: 'HP' },
  { id: 'top', label: 'Target Top Speed', value: 420, unit: 'KM/H' },
  { id: 'accel', label: 'Target 0–100 km/h', value: 2.3, decimals: 1, unit: 'SEC' },
  { id: 'torque', label: 'Combined Torque', value: 1400, unit: 'NM' },
];

export const PERFORMANCE = {
  title: 'Performance without limits',
  intro: 'An extraordinary fusion of electrified power, precision engineering and uncompromising performance. The VELTRON X1 is designed to challenge the boundaries of automotive possibility.',
};

export const POWERTRAIN = {
  title: 'Power without compromise',
  intro: 'At the heart of the VELTRON X1 lies an advanced twin-turbocharged V8 hybrid powertrain, combining combustion performance with electrified precision.',
  specs: [
    '4.0-litre twin-turbo V8', '3,996 cc displacement', '950 HP combustion engine', '300 HP electric motor',
    '1,250 HP combined output', '1,400 Nm combined torque', '9,000 RPM maximum engine speed', '8.5 kWh hybrid battery',
    'Eight-speed dual-clutch transmission', 'All-wheel drive', 'Mid-engine configuration', 'Advanced liquid cooling', 'Titanium exhaust system',
  ],
};

export const AERO = {
  title: 'Engineered to defy limits',
  intro: 'Every surface serves a purpose. Sculpted airflow channels, intelligent aerodynamic systems and lightweight materials work together to deliver exceptional stability and precision.',
  highlights: [
    'Carbon-fibre monocoque chassis', 'Active aerodynamic rear wing', 'Carbon-fibre front splitter', 'Advanced rear diffuser',
    'Adaptive suspension', 'Adjustable ride height', 'Electronic torque vectoring', 'Intelligent stability control',
  ],
};

export const INTERIOR = {
  title: 'Precision meets luxury',
  intro: 'A cockpit designed around the driver. Every material, surface and control reflects a balance between motorsport-inspired performance and contemporary luxury.',
  features: [
    'Premium black Alcantara', 'Carbon-fibre bucket seats', 'Luxury leather upholstery', 'Velocity Red contrast stitching', 'Digital instrument cluster',
    'Central touchscreen', 'Customisable ambient lighting', 'Premium audio system', 'Climate control', 'Smartphone connectivity',
  ],
};

export const TECH = {
  title: 'Intelligence at every turn',
  intro: 'Systems that manage energy, grip and information so the driver can concentrate on the road.',
  features: [
    'Intelligent hybrid energy management', 'Real-time performance telemetry', 'Launch control', 'Adaptive traction management', 'Parking camera', 'Vehicle diagnostics',
  ],
};

/** Mode names are supplied; the one-line descriptions are conceptual and can be edited freely. */
export const MODES = [
  { id: 'comfort', name: 'Comfort', text: 'Relaxed response and smooth shifts for everyday driving.' },
  { id: 'sport', name: 'Sport', text: 'Sharper throttle, steering and gear changes.' },
  { id: 'track', name: 'Track', text: 'Maximum performance settings for circuit driving.' },
  { id: 'velocity', name: 'Velocity', text: 'The most aggressive character, focused on straight-line speed.' },
  { id: 'electric', name: 'Electric', text: 'Quiet, electric-only running for low-speed driving.' },
];

export const SPEC_ROWS: [string, string][] = [
  ['Engine', '4.0L Twin-Turbo V8 Hybrid'], ['Combined power', '1,250 HP'], ['Combined torque', '1,400 Nm'],
  ['Target top speed', '420 km/h'], ['Target 0–100 km/h', '2.3 seconds'], ['Target 0–200 km/h', '6.5 seconds'], ['Target 0–300 km/h', '13.8 seconds'],
  ['Dry weight', '1,480 kg'], ['Length', '4,680 mm'], ['Width', '2,050 mm'], ['Height', '1,150 mm'], ['Wheelbase', '2,720 mm'],
  ['Fuel capacity', '75 litres'], ['Battery capacity', '8.5 kWh'], ['Transmission', '8-speed DCT'], ['Drivetrain', 'All-wheel drive'],
  ['Seating', '2'], ['Chassis', 'Carbon-fibre monocoque'], ['Exterior', 'Titanium Silver'],
];

export const ABOUT = {
  title: 'Beyond the limits',
  paragraphs: [
    'VELTRON represents a vision of automotive excellence where electrified performance, precision engineering and uncompromising design converge.',
    'The X1 is a statement of ambition, combining extraordinary power with futuristic technology and sculpted aerodynamic architecture.',
    'Every detail reflects a philosophy of challenging conventional boundaries.',
  ],
};

export const ENQUIRY = {
  title: 'Experience the extraordinary',
  intro: 'Tell us how you would like to experience the VELTRON X1. This form checks your details but does not send them, and no payment is taken.',
  types: ['Purchase enquiry', 'Private viewing', 'Press and media', 'General enquiry'],
};

/** Component panel content (360° showroom). Each group is a list of bullets. */
export const COMPONENT_POINTS: Record<string, { title?: string; items: string[] }[]> = {
  headlights: [{ items: ['Adaptive Matrix LED technology', 'Intelligent high-beam control', 'Integrated daytime running lights', 'Adaptive cornering illumination'] }],
  doors: [{ items: ['Lightweight carbon-fibre construction', 'Flush aerodynamic handles', 'Keyless entry', 'Soft-close mechanism', 'Reinforced side-impact protection'] }],
  wheels: [
    { title: 'Wheels', items: ['20-inch front forged alloy wheels', '21-inch rear forged alloy wheels', 'Front tyres: 285/30 ZR20', 'Rear tyres: 355/25 ZR21'] },
    { title: 'Brakes', items: ['Carbon-ceramic braking system', '410 mm front and 390 mm rear brake discs', 'Eight-piston front and six-piston rear calipers', 'Velocity Red brake calipers', 'Regenerative braking'] },
  ],
  'rear-wing': [{ items: ['Active aerodynamic technology', 'Adjustable wing angle', 'High-speed stability', 'Low-drag configuration', 'Air-braking functionality'] }],
  intakes: [{ items: ['Precision-engineered airflow channels', 'Advanced engine cooling', 'Intercooler ventilation', 'Optimised aerodynamic efficiency'] }],
  'front-splitter': [{ items: ['Lightweight carbon-fibre construction', 'Increased front downforce', 'Enhanced high-speed stability'] }],
  'rear-diffuser': [{ items: ['Advanced underbody airflow management', 'Reduced aerodynamic turbulence', 'Enhanced rear downforce'] }],
  taillights: [{ items: ['Ultra-slim LED technology', 'Dynamic turn indicators', 'Signature futuristic lighting'] }],
  roof: [{ items: ['Lightweight carbon-fibre construction', 'Aerodynamic profile', 'Optimised centre of gravity'] }],
};

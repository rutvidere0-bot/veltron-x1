import { Section, Photo } from './Section';
import { AERO, POWERTRAIN } from '../../content/specs';
import { IMAGES } from '../../content/site';

/** Engine & hybrid powertrain (#engineering) and aerodynamics & engineering (#aerodynamics). */
export function Engineering() {
  return (
    <>
      <Section id="engineering" eyebrow="Engine and powertrain" title={POWERTRAIN.title} intro={POWERTRAIN.intro} className="alt">
        <div className="split">
          <figure className="reveal"><Photo img={IMAGES.engine} /></figure>
          <ul className="ticks reveal" aria-label="Powertrain specifications">{POWERTRAIN.specs.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      </Section>
      <Section id="aerodynamics" eyebrow="Aerodynamics and engineering" title={AERO.title} intro={AERO.intro}>
        <div className="split">
          <ul className="ticks reveal" aria-label="Engineering highlights">{AERO.highlights.map((t) => <li key={t}>{t}</li>)}</ul>
          <figure className="reveal"><Photo img={IMAGES.rearWing} /></figure>
        </div>
        <figure className="wide-figure reveal"><Photo img={IMAGES.wheel} /></figure>
      </Section>
    </>
  );
}

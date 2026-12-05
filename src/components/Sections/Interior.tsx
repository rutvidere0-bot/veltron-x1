import { Section, Photo } from './Section';
import { INTERIOR } from '../../content/specs';
import { IMAGES } from '../../content/site';

export function Interior() {
  return (
    <Section id="interior" eyebrow="Interior" title={INTERIOR.title} intro={INTERIOR.intro} className="alt">
      <div className="split">
        <figure className="reveal"><Photo img={IMAGES.interior} /></figure>
        <ul className="ticks reveal" aria-label="Interior features">{INTERIOR.features.map((f) => <li key={f}>{f}</li>)}</ul>
      </div>
    </Section>
  );
}

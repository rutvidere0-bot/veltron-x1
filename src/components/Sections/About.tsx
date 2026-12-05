import { Section, Photo } from './Section';
import { ABOUT } from '../../content/specs';
import { IMAGES } from '../../content/site';

export function About() {
  return (
    <Section id="about" eyebrow="About VELTRON" title={ABOUT.title} className="alt">
      <div className="split">
        <div className="reveal">{ABOUT.paragraphs.map((p) => <p key={p} className="lede">{p}</p>)}</div>
        <figure className="reveal"><Photo img={IMAGES.rearQuarter} /></figure>
      </div>
    </Section>
  );
}

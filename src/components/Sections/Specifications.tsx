import { Section } from './Section';
import { DRAFT_NOTE, SPEC_ROWS } from '../../content/specs';

export function Specifications() {
  return (
    <Section id="specifications" eyebrow="Specifications" title="Technical specifications" intro="The complete VELTRON X1 specification sheet.">
      <div className="spec-groups reveal">
        <table className="spec-table">
          <caption>VELTRON X1 specifications · performance figures are targets</caption>
          <thead className="sr-only"><tr><th scope="col">Specification</th><th scope="col">Value</th></tr></thead>
          <tbody>{SPEC_ROWS.map(([k, v]) => (<tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>))}</tbody>
        </table>
      </div>
      <p className="fine reveal">{DRAFT_NOTE}</p>
    </Section>
  );
}

import { useRef, useState, type FormEvent } from 'react';
import { Section } from './Section';
import { ENQUIRY } from '../../content/specs';
import { RadialGlowButton } from '../RadialGlowButton/RadialGlowButton';

type Errors = Partial<Record<'name' | 'email' | 'consent', string>>;

/**
 * Honest enquiry form: validates, then states plainly that nothing was sent.
 * No backend, no payment, no fake confirmation. To go live, post `values` to a form service in `submit`.
 */
export function Enquiry() {
  const [errors, setErrors] = useState<Errors>({});
  const [checked, setChecked] = useState<null | 'purchase' | 'viewing'>(null);
  const intent = useRef<'purchase' | 'viewing'>('purchase');

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const next: Errors = {};
    if (!String(f.get('name') ?? '').trim()) next.name = 'Please enter your name.';
    if (!/^\S+@\S+\.\S+$/.test(String(f.get('email') ?? '').trim())) next.email = 'Please enter a valid email address.';
    if (!f.get('consent')) next.consent = 'Please confirm to continue.';
    setErrors(next);
    setChecked(Object.keys(next).length === 0 ? intent.current : null);
    if (Object.keys(next).length) (e.currentTarget.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus();
  };

  return (
    <Section id="enquire" eyebrow="Enquire" title={ENQUIRY.title} intro={ENQUIRY.intro}>
      <form className="enquiry reveal" onSubmit={submit} noValidate>
        <div className="field"><label htmlFor="enq-name">Full name</label><input id="enq-name" name="name" autoComplete="name" aria-invalid={!!errors.name} aria-describedby={errors.name ? 'enq-name-e' : undefined} />{errors.name && <p id="enq-name-e" className="err">{errors.name}</p>}</div>
        <div className="field"><label htmlFor="enq-email">Email</label><input id="enq-email" name="email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? 'enq-email-e' : undefined} />{errors.email && <p id="enq-email-e" className="err">{errors.email}</p>}</div>
        <div className="field"><label htmlFor="enq-phone">Phone number</label><input id="enq-phone" name="phone" type="tel" autoComplete="tel" /></div>
        <div className="field"><label htmlFor="enq-country">Country</label><input id="enq-country" name="country" autoComplete="country-name" /></div>
        <div className="field full"><label htmlFor="enq-type">Enquiry type</label><select id="enq-type" name="type">{ENQUIRY.types.map((i) => <option key={i}>{i}</option>)}</select></div>
        <div className="field full"><label htmlFor="enq-msg">Message</label><textarea id="enq-msg" name="message" rows={4} /></div>
        <div className="field full check"><input id="enq-consent" name="consent" type="checkbox" aria-invalid={!!errors.consent} /><label htmlFor="enq-consent">I understand this form does not send my details, no one will contact me and no payment is taken.</label>{errors.consent && <p className="err">{errors.consent}</p>}</div>
        <div className="full actions">
          <RadialGlowButton type="submit" onClick={() => { intent.current = 'purchase'; }}>Enquire to Purchase</RadialGlowButton>
          <RadialGlowButton type="submit" variant="ghost" onClick={() => { intent.current = 'viewing'; }}>Request a Private Viewing</RadialGlowButton>
        </div>
        <p className="full status" role="status" aria-live="polite">
          {checked && `Your details look valid, but this website has no enquiry service connected: your ${checked === 'viewing' ? 'private viewing request' : 'purchase enquiry'} has not been sent and no one will contact you.`}
        </p>
      </form>
    </Section>
  );
}

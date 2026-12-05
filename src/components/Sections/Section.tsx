import type { ReactNode } from 'react';

interface Props { id: string; eyebrow: string; title: string; intro?: string; children?: ReactNode; className?: string }

/** Shared section frame: eyebrow, h2, intro. Sections are landmarks labelled by their heading. */
export function Section({ id, eyebrow, title, intro, children, className }: Props) {
  return (
    <section id={id} className={`section${className ? ` ${className}` : ''}`} aria-labelledby={`${id}-title`}>
      <div className="section-inner">
        <header className="section-head reveal">
          <p className="eyebrow">{eyebrow}</p>
          <h2 id={`${id}-title`}>{title}</h2>
          {intro && <p className="section-intro">{intro}</p>}
        </header>
        {children}
      </div>
    </section>
  );
}

const BASE = import.meta.env.BASE_URL;
export function Photo({ img, className, sizes }: { img: { src: string; alt: string; w: number; h: number }; className?: string; sizes?: string }) {
  return <img className={`photo${className ? ` ${className}` : ''}`} src={`${BASE}${img.src}`} alt={img.alt} width={img.w} height={img.h} loading="lazy" decoding="async" sizes={sizes} />;
}

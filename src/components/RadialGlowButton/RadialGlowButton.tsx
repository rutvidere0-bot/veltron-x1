import { useRef, type MouseEvent, type ReactNode } from 'react';

/**
 * STAND-IN for the original RadialGlowButton (its source was not supplied yet).
 * Same name and a conventional API, so the original can replace this file without touching any caller:
 *   <RadialGlowButton href="#enquire" onClick={…} type="submit" variant="solid | ghost">label</RadialGlowButton>
 */
interface Props {
  children: ReactNode;
  href?: string;
  onClick?: (e: MouseEvent<HTMLElement>) => void;
  type?: 'button' | 'submit';
  variant?: 'solid' | 'ghost';
  className?: string;
  disabled?: boolean;
}

export function RadialGlowButton({ children, href, onClick, type = 'button', variant = 'solid', className, disabled }: Props) {
  const ref = useRef<HTMLElement>(null);
  const move = (e: MouseEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  const cls = `rgb-btn rgb-${variant}${className ? ` ${className}` : ''}`;
  const inner = (<><span className="rgb-glow" aria-hidden="true" /><span className="rgb-label">{children}</span></>);
  if (href) return <a ref={ref as React.Ref<HTMLAnchorElement>} className={cls} href={href} onClick={onClick} onMouseMove={move}>{inner}</a>;
  return <button ref={ref as React.Ref<HTMLButtonElement>} className={cls} type={type} onClick={onClick} onMouseMove={move} disabled={disabled}>{inner}</button>;
}

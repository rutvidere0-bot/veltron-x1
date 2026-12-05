import { NAV, SITE } from '../../content/site';

export function SiteFooter() {
  return (
    <footer className="site-foot">
      <div className="foot-inner">
        <p className="foot-brand">{SITE.product}</p>
        <nav aria-label="Footer"><ul>{NAV.map((n) => <li key={n.id}><a href={`#${n.id}`}>{n.label}</a></li>)}</ul></nav>
        <p className="foot-note">{SITE.concept}</p>
        <p className="foot-note">{SITE.copyright}</p>
      </div>
    </footer>
  );
}

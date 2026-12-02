import { MotionToggle } from '@/components/ui/MotionToggle';
import { PROFILE } from '@/content/profile';
import { FOOTER } from '@/content/site';
import { lifecycle } from '@/lib/lifecycle';
import { CONTENT_UPDATED } from '@/seo/dates';

/** Footer finale (DESIGN 8.8), ink tone. The year comes from CONTENT_UPDATED, never `new Date()` (hydration). */
export function Footer() {
  const year = CONTENT_UPDATED.slice(0, 4);
  return (
    <footer className="site-footer" data-tone="ink" data-layer="content">
      <div className="site-footer__box">
        <p className="site-footer__name t-name">
          <span className="site-footer__line">Mohammad</span>{' '}
          <span className="site-footer__line">Hamza</span>
        </p>
        <div className="site-footer__links">
          <ul className="site-footer__list">
            {FOOTER.links.map((l) => (
              <li key={l.label}>
                <a className="util-link" href={l.href} {...(l.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                  {l.label}
                </a>
              </li>
            ))}
            {PROFILE.resumePdf && (
              <li>
                <a className="util-link" href={PROFILE.resumePdf}>Résumé (PDF)</a>
              </li>
            )}
          </ul>
          <button type="button" className="util-link site-footer__top" onClick={() => lifecycle.scrollToTop()}>
            {FOOTER.backToTop}
          </button>
        </div>
        <div className="site-footer__colophon">
          <div className="site-footer__text">
            {FOOTER.colophon.map((t) => (
              <p key={t} className="t-xs">{t}</p>
            ))}
            <p className="t-xs">{FOOTER.credit}</p>
          </div>
          <p className="t-xs site-footer__year">
            {PROFILE.name}, <span className="num">{year}</span>
          </p>
          <div data-motion-toggle-slot>
            <MotionToggle />
          </div>
        </div>
      </div>
    </footer>
  );
}

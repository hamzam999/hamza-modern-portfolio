import { AB_SWITCH } from '@/lib/abSwitch';
import { AbSwitch } from './AbSwitch';
import { MotionToggle } from '@/components/ui/MotionToggle';
import { FOOTER_LINKS } from '@/content/site';
import { LOCALES, NATIVE_NAME, SHORT, fmt, localePath, splitPath } from '@/i18n/locales';
import { LocaleLink as Link, useLocale, useT } from '@/i18n/react';
import { useProfile } from '@/i18n/localize';
import { lifecycle } from '@/lib/lifecycle';
import { CONTENT_UPDATED } from '@/seo/dates';
import { useLocation } from 'react-router-dom';

/** Footer: ink tone, the name set large, link pills, language links (no-JS switcher), colophon. The year comes from CONTENT_UPDATED, never `new Date()` (hydration). */
export function Footer() {
  const year = CONTENT_UPDATED.slice(0, 4);
  const t = useT();
  const f = t.ui.footer;
  const profile = useProfile();
  const locale = useLocale();
  const { pathname, search } = useLocation();
  const here = splitPath(pathname).path;
  const labels: Record<string, string> = { allProjects: f.allProjects, arcade: f.arcade, email: profile.email, linkedin: 'LinkedIn', github: 'GitHub', llms: f.llms };
  return (
    <footer className="site-footer" data-tone="ink" data-layer="content">
      <div className="site-footer__box">
        <p className="site-footer__name">
          <span className="site-footer__line">{t.hero.nameLines[0]}</span>{' '}
          <span className="site-footer__line">{t.hero.nameLines[1]}</span>
        </p>
        <p className="site-footer__role">
          <img className="site-footer__mark" src="/favicon.svg" width="44" height="44" alt="" loading="lazy" />
          {f.roleLine}
        </p>
        <div className="site-footer__links">
          <ul className="site-footer__list">
            {FOOTER_LINKS.map((l) => (
              <li key={l.key}>
                {l.kind === 'internal' ? (
                  <Link className="util-link" to={l.href}>{labels[l.key]}</Link>
                ) : (
                  <a
                    className="util-link"
                    href={l.key === 'llms' ? localePath(locale, l.href) : l.href}
                    {...(l.kind === 'external' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  >
                    {l.key === 'email' || l.key === 'linkedin' || l.key === 'github' ? <bdi>{labels[l.key]}</bdi> : labels[l.key]}
                  </a>
                )}
              </li>
            ))}
            {AB_SWITCH && (
              <li>
                <AbSwitch className="util-link ab-switch" />
              </li>
            )}
            {profile.resumePdf && (
              <li>
                <a className="util-link" href={profile.resumePdf}>Resume (PDF)</a>
              </li>
            )}
          </ul>
          <button type="button" className="util-link site-footer__top" onClick={() => lifecycle.scrollToTop()}>
            {f.backToTop}
          </button>
        </div>
        <nav className="site-footer__langs" aria-label={f.languages}>
          <ul>
            {LOCALES.map((l) => (
              <li key={l}>
                <a
                  className="util-link"
                  href={localePath(l, here) + (search || '')}
                  lang={l}
                  hrefLang={l}
                  aria-current={l === locale ? 'true' : undefined}
                  data-lang-link={l}
                >
                  <span aria-hidden="true">{SHORT[l]}</span>
                  <span className="sr-only">{NATIVE_NAME[l]}</span>
                  <span className="site-footer__lname" aria-hidden="true"> {NATIVE_NAME[l]}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="site-footer__colophon">
          <p className="site-footer__year">{fmt(f.copyright, { year })}</p>
          <div data-motion-toggle-slot>
            <MotionToggle />
          </div>
        </div>
      </div>
    </footer>
  );
}

import { useEffect, useState } from 'react';
import { LEVELS } from '@/content/levels';
import { SOCIAL_LINKS } from '@/content/profile';
import { selectUnlockedArcade, useGame } from '@/game/store';
import { useLevelNav } from '@/lib/useLevelNav';
import { fmt, localePath } from '@/i18n/locales';
import { useFeatured, useProfile } from '@/i18n/localize';
import { Link, useHref, useLocation } from '@/i18n/router';
import { useLocale, useT } from '@/i18n/react';
import { HamzaMark } from '@/components/brand/HamzaMark';
import { AB_SWITCH_ON, abSwitchHref } from '@/lib/abSwitch';
import { trackEvent } from '@/lib/analytics';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ResetProgress, SettingsToggles } from './Settings';

const door = () => {
  useGame.getState().grant('door:contact');
};

const firstSentence = (s: string) => (s.split('. ')[0] ?? s).replace(/\.$/, '') + '.';

export function Footer() {
  const { pathname, search, hash } = useLocation();
  const t = useT();
  const f = t.footer;
  // The prerendered HTML has no query or hash; add them after hydration so the first render matches the server.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const locale = useLocale();
  const href = useHref();
  const PROFILE = useProfile();
  const FEATURED = useFeatured();
  const goLevel = useLevelNav();
  const unlocked = useGame(selectUnlockedArcade);
  const arcadeSeen = useGame((s) => s.arcadeSeen);
  const setPassportOpen = useGame((s) => s.setPassportOpen);
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__cols">
          <div className="footer__col footer__col--intro">
            <p className="footer__name">
              <HamzaMark className="footer__logo" />
              {t.name}
            </p>
            <p className="footer__role">{PROFILE.title}</p>
            <p className="footer__bio">{firstSentence(PROFILE.summary[0] ?? '')}</p>
          </div>
          <nav aria-label={t.ui.footerLevels} className="footer__col">
            <h2 className="footer__title">{f.levels}</h2>
            <ul className="footer__list">
              {LEVELS.map((l, i) => (
                <li key={l.id}>
                  <a
                    href={pathname === '/' ? `#${l.anchor}` : href(`/#${l.anchor}`)}
                    onClick={(e) => {
                      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                      e.preventDefault();
                      goLevel(l.anchor);
                    }}
                  >
                    {t.levels[i]?.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label={t.ui.footerArchive} className="footer__col">
            <h2 className="footer__title">{f.archive}</h2>
            <ul className="footer__list">
              <li><Link to="/projects">{t.ui.allProjects}</Link></li>
              {FEATURED.slice(0, 5).map((p) => (
                <li key={p.slug}>
                  <Link to={`/projects/${p.slug}`}>{p.cardTitle}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="footer__col">
            <h2 className="footer__title">{f.elsewhere}</h2>
            <ul className="footer__list">
              <li><a href={`mailto:${SOCIAL_LINKS.email}`} onClick={door}>{f.email}</a></li>
              <li><a href={SOCIAL_LINKS.linkedin} rel="noopener noreferrer" onClick={door}>LinkedIn</a></li>
              <li><a href={SOCIAL_LINKS.github} rel="noopener noreferrer" onClick={door}>GitHub</a></li>
              {PROFILE.resumePdf && <li><a href={PROFILE.resumePdf} onClick={door}>{t.ui.resume}</a></li>}
            </ul>
          </div>
          <div className="footer__col">
            <h2 className="footer__title">{f.extras}</h2>
            <ul className="footer__list">
              <li>
                <Link to="/arcade">{unlocked && !arcadeSeen ? t.ui.arcadeNew : t.ui.arcade}</Link>
              </li>
              <li>
                <button type="button" className="footer__linkbtn" aria-haspopup="dialog" onClick={() => setPassportOpen(true)}>
                  {t.ui.passport}
                </button>
              </li>
              <li><Link to="/interview-framework">{t.ui.interview}</Link></li>
              <li><a href={localePath(locale, '/llms.txt')} type="text/plain">llms.txt</a></li>
            </ul>
          </div>
        </div>
        <div className="footer__lang">
          <h2 className="footer__title">{f.languages}</h2>
          <LanguageSwitcher variant="list" />
        </div>
        {AB_SWITCH_ON && (
          <p className="footer__ab">
            <a className="ab-switch" href={abSwitchHref(localePath(locale, pathname), mounted ? search : '', mounted ? hash : '')} onClick={() => trackEvent({ event: 'ab_switch', ab_from: 'a', ab_to: 'b' })}>
              {f.tryNew}
              <svg aria-hidden="true" className="ab-switch__arrow" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5" /></svg>
            </a>
          </p>
        )}
        <div className="footer__settings">
          <SettingsToggles />
          <ResetProgress />
        </div>
        <p className="footer__colophon">
          {f.icons}<br />
          {fmt(f.built, { year: __BUILD_YEAR__, name: t.name })}
        </p>
      </div>
    </footer>
  );
}

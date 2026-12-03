import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { HIRE, NAV, navCurrent } from '@/content/site';
import { LocaleLink as Link, useT } from '@/i18n/react';
import { splitPath } from '@/i18n/locales';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Menu } from './Menu';

/**
 * Fixed top bar on every page: logo mark left (public/favicon.svg as an img, so it costs no JS bytes); right, the nav (from 900 px) or the Menu button (below), and the
 * "Hire me" pill. Each control is its own pill, so content can scroll under the gaps without clashing with it.
 */
export function Header() {
  const { pathname: full } = useLocation();
  const pathname = splitPath(full).path;
  const t = useT();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // A cream backing bar fades in once the page has scrolled, so running text never collides with the pills.
  useEffect(() => {
    const on = () => setScrolled(scrollY > 40);
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, [full]);
  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`} data-header>
      <div className="site-header__bar">
        <Link to="/" className="site-header__logo" aria-label={t.ui.logoLabel}>
          <img src="/favicon.svg" width="40" height="40" alt="" />
        </Link>
        <div className="site-header__end">
          <nav aria-label={t.ui.mainNav} className="site-header__nav">
            <ul>
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link to={n.href} className="nav-link" aria-current={navCurrent(n.href, pathname)}>
                    {t.ui.nav[n.key]}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <button
            type="button"
            className="menu-button pill"
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen(true)}
          >
            {t.ui.menu.open}
          </button>
          <LanguageSwitcher variant="header" />
          <Link to={HIRE.href} className="hire">
            {t.ui.hire}
            <svg aria-hidden="true" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 17 17 7M8 7h9v9" />
            </svg>
          </Link>
        </div>
      </div>
      <Menu id="site-menu" open={open} onClose={() => setOpen(false)} />
    </header>
  );
}

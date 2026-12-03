import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { HIRE, MENU, NAV } from '@/content/site';
import { Menu } from './Menu';

/**
 * Fixed top bar on every page: logo pill left; right, the nav (tablet and up) or the Menu button (phones), and the
 * "Hire me" pill. Each control is its own pill, so content can scroll under the gaps without clashing with it.
 */
export function Header() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // A cream backing bar fades in once the page has scrolled, so running text never collides with the pills.
  useEffect(() => {
    const on = () => setScrolled(scrollY > 40);
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, [pathname]);
  const onWork = pathname.startsWith('/projects');
  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`} data-header>
      <div className="site-header__bar">
        <Link to="/" className="site-header__logo" lang="ar" dir="rtl" aria-label={HIRE.logoLabel}>
          {HIRE.logo}
        </Link>
        <div className="site-header__end">
          <nav aria-label="Main" className="site-header__nav">
            <ul>
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link to={n.href} className="nav-link" aria-current={n.href === '/projects' && onWork ? 'page' : undefined}>
                    {n.label}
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
            {MENU.open}
          </button>
          <Link to={HIRE.href} className="hire">
            {HIRE.label}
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

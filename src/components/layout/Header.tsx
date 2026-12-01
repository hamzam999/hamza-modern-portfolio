import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { HamzaMark } from '@/components/brand/HamzaMark';
import { MENU, NAV } from '@/content/site';
import { Menu } from './Menu';

/** Fixed header on every page (DESIGN 8.1). Desktop shows the nav; phones show a Menu button and the overlay. */
export function Header() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const onWork = pathname.startsWith('/projects');
  return (
    <header className="site-header" data-header>
      <div className="site-header__bar">
        <Link to="/" className="site-header__mark" aria-label="Mohammad Hamza, home">
          <HamzaMark className="mark" />
        </Link>
        <nav aria-label="Main" className="site-header__nav">
          {NAV.map((n) => (
            <Link key={n.href} to={n.href} className="nav-link" aria-current={n.href === '/projects' && onWork ? 'page' : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          className="menu-button nav-link"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen(true)}
        >
          {MENU.open}
        </button>
      </div>
      <Menu id="site-menu" open={open} onClose={() => setOpen(false)} />
    </header>
  );
}

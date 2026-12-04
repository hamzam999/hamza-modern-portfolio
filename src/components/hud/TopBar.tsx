import { lazy, Suspense, useRef, useState } from 'react';
import { Link, useHref, useLocation, useNavigate } from '@/i18n/router';
import { fmt } from '@/i18n/locales';
import { useT } from '@/i18n/react';
import { useGame } from '@/game/store';
import { IconGamepad, IconMenu } from '@/components/icons/Icons';
import { useLevelNav } from '@/lib/useLevelNav';
import { HamzaMark } from '@/components/brand/HamzaMark';
import { LanguageSwitcher } from './LanguageSwitcher';
import { LevelLabel } from './LevelLabel';
import { LevelNav } from './LevelNav';
import { XPCounter } from './XPCounter';

const MenuDialog = lazy(() => import('./MenuDialog').then((m) => ({ default: m.MenuDialog })));
const PassportDialog = lazy(() => import('./Passport').then((m) => ({ default: m.PassportDialog })));

/** Fixed top bar (plan 5.7): logo, six level links, level label, XP counter (opens the Passport), Arcade, Hire me, Menu. Never hides on scroll. */
export function TopBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const t = useT();
  const href = useHref();
  const goLevel = useLevelNav();
  const [menu, setMenu] = useState(false);
  const passport = useGame((s) => s.passportOpen);
  const setPassport = useGame((s) => s.setPassportOpen);
  const pending = useRef<(() => void) | null>(null);
  const passportSeen = useRef(false);
  const menuSeen = useRef(false);
  if (menu) menuSeen.current = true;
  if (passport) passportSeen.current = true;

  return (
    <header className="topbar">
      <div className="topbar__inner">
        <Link to="/" className="topbar__home" aria-label={fmt(t.ui.homeLabel, { name: t.name })}>
          <HamzaMark className="topbar__logo" />
          <span className="topbar__name" aria-hidden="true">{t.name}</span>
        </Link>
        <div className="topbar__center">
          <LevelLabel />
          <LevelNav />
        </div>
        <div className="topbar__right">
          <XPCounter />
          <LanguageSwitcher variant="header" />
          <Link to="/arcade" className="topbar__btn topbar__arcade" aria-current={pathname === '/arcade' ? 'page' : undefined}>
            <IconGamepad />
            <span className="topbar__btntext topbar__arcadetext">{t.ui.arcade}</span>
          </Link>
          <a
            className="btn btn--primary on-accent topbar__hire"
            href={pathname === '/' ? '#level-contact' : href('/#level-contact')}
            onClick={(e) => {
              if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              goLevel('level-contact');
            }}
          >
            {t.ui.hire}
          </a>
          <button type="button" className="topbar__btn topbar__menu" aria-haspopup="dialog" onClick={() => setMenu(true)}>
            <IconMenu />
            <span className="sr-only">{t.ui.menu}</span>
          </button>
        </div>
      </div>
      {(menu || menuSeen.current) && (
      <Suspense fallback={null}>
      <MenuDialog
        open={menu}
        onClose={() => setMenu(false)}
        onNavigate={(a) => (pending.current = a)}
        onOpenPassport={() => setPassport(true)}
        onAfterClose={() => {
          const a = pending.current;
          pending.current = null;
          a?.();
        }}
        goLevel={goLevel}
        navigate={(to) => navigate(to)}
      />
      </Suspense>
      )}
      {(passport || passportSeen.current) && (
        <Suspense fallback={null}>
          <PassportDialog open={passport} onClose={() => setPassport(false)} />
        </Suspense>
      )}
    </header>
  );
}

import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useT } from '@/i18n/react';
import { splitPath } from '@/i18n/locales';

// [nudge, dismiss]
const COPY = {
  en: ['Same work, a different look. Try the classic UI.', 'Dismiss'],
  ar: ['العمل نفسه بمظهر مختلف. جرّب الواجهة الكلاسيكية.', 'إغلاق'],
  de: ['Gleiche Arbeit, anderer Look. Probiere die klassische Oberfläche.', 'Schließen'],
  es: ['El mismo trabajo con otro aspecto. Prueba la versión clásica.', 'Cerrar'],
  fr: ['Le même travail, un autre style. Essayez la version classique.', 'Fermer'],
} as const;

const NUDGED = 'ui:nudged';

/** Storage can be blocked; the switch then does nothing. */
function stored<T>(fn: () => T): T | null {
  try { return fn(); } catch { return null; }
}

/** True once per session, when the contact section of the home page has been scrolled to. */
function useNudge(enabled: boolean, pathname: string) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    setOn(false);
    if (!enabled || stored(() => sessionStorage.getItem(NUDGED))) return;
    let io: IntersectionObserver | undefined;
    // The page may still be mounting after a route change.
    const id = window.setTimeout(() => {
      const target = document.querySelector('#contact');
      if (!target) return;
      io = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io?.disconnect();
        stored(() => sessionStorage.setItem(NUDGED, '1'));
        setOn(true);
      }, { rootMargin: '0px 0px -40% 0px' });
      io.observe(target);
    }, 500);
    return () => { clearTimeout(id); io?.disconnect(); };
  }, [enabled, pathname]);
  return [on, () => setOn(false)] as const;
}

/**
 * Switch between the two UIs of the site, pop (default) and classic. The URL stays: the choice is saved in localStorage
 * and the page reloads (index.html of the pop app picks the app to show). The floating one nudges at the contact section.
 */
export function UiToggle({ variant }: { variant: 'header' | 'float' }) {
  const { pathname } = useLocation();
  const { locale } = splitPath(pathname);
  const label = useT().ui.abSwitch;
  const [nudgeText, dismiss] = COPY[locale];
  const [nudge, close] = useNudge(variant === 'float', pathname);
  const go = () => {
    stored(() => localStorage.setItem('ui', 'classic'));
    history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    location.reload();
  };
  const button = (
    <button type="button" className={`ui-toggle ui-toggle--${variant}${nudge ? ' is-nudging' : ''}`} data-ui="pop" aria-label={label} title={label} onClick={go}>
      <span className="ui-toggle__label" data-on data-text="Pop" aria-hidden="true" />
      <span className="ui-toggle__track" aria-hidden="true"><span className="ui-toggle__knob" /></span>
      <span className="ui-toggle__label" data-text="Classic" aria-hidden="true" />
    </button>
  );
  if (variant === 'header') return button;
  return (
    <>
      <div role="status">
        {nudge && (
          <p className="ui-nudge">
            <button type="button" className="ui-nudge__go" onClick={go}>{nudgeText}</button>
            <button type="button" className="ui-nudge__close" aria-label={dismiss} onClick={close}>×</button>
          </p>
        )}
      </div>
      {button}
    </>
  );
}

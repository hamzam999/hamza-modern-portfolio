import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { NAV, navCurrent } from '@/content/site';
import { LocaleLink as Link, useT } from '@/i18n/react';
import { splitPath } from '@/i18n/locales';
import { LanguageSwitcher } from './LanguageSwitcher';
import { lifecycle } from '@/lib/lifecycle';

interface Props {
  id: string;
  open: boolean;
  onClose: () => void;
}

/** Waits for the CSS transition (zero under reduced motion), then closes the dialog. */
function closeAnimated(el: HTMLDialogElement, done: () => void) {
  if (!el.open) return done();
  el.removeAttribute('data-open');
  const cs = getComputedStyle(el);
  const ms = parseFloat(cs.transitionDuration) * (cs.transitionDuration.endsWith('ms') ? 1 : 1000);
  const finish = () => {
    el.removeEventListener('transitionend', finish);
    if (el.open) el.close();
    done();
  };
  if (!(ms > 2)) return finish();
  el.addEventListener('transitionend', finish, { once: true });
  window.setTimeout(finish, ms + 100);
}

/**
 * Phone menu: native modal `<dialog>` (top layer, inert background, Escape), ink tone, links at t-xl.
 * Keeps a Tab trap that wraps first and last. Smooth scroll is stopped while it is open. Focus returns to the
 * Menu button on close (platform behavior for showModal).
 */
export function Menu({ id, open, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const { pathname: full } = useLocation();
  const pathname = splitPath(full).path;
  const t = useT();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      lifecycle.stopScroll();
      requestAnimationFrame(() => requestAnimationFrame(() => el.setAttribute('data-open', '')));
    } else if (!open && el.open) {
      closeAnimated(el, () => lifecycle.startScroll());
    }
  }, [open]);

  // A click on a menu link must close the dialog before the engine's capture handler starts a page
  // transition: a modal dialog sits in the top layer, above the curtain. window capture runs first.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      const el = ref.current;
      const a = (e.target as Element | null)?.closest?.('a[href]');
      if (!el || !a || !el.contains(a)) return;
      el.removeAttribute('data-open');
      if (el.open) el.close();
      lifecycle.startScroll();
      onClose();
    };
    window.addEventListener('click', onClick, true);
    return () => window.removeEventListener('click', onClick, true);
  }, [open, onClose]);

  // Safety net: never leave the page scroll-locked if the route changes under an open menu.
  useEffect(() => {
    const el = ref.current;
    if (el?.open) {
      el.close();
      lifecycle.startScroll();
      onClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full]);

  return (
    <dialog
      id={id}
      ref={ref}
      className="menu"
      data-tone="ink"
      data-lenis-prevent
      aria-label={t.ui.menu.label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Tab') return;
        const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)'));
        const first = items[0];
        const last = items[items.length - 1];
        if (!first || !last) return;
        const active = document.activeElement;
        if (e.shiftKey && (active === first || active === e.currentTarget)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }}
    >
      <div className="menu__top">
        <Link to="/" className="site-header__logo" aria-label={t.ui.logoLabel} onClick={onClose}>
          <img src="/favicon.svg" width="40" height="40" alt="" />
        </Link>
        <button type="button" className="pill" onClick={onClose}>
          {t.ui.menu.close}
        </button>
      </div>
      <nav aria-label={t.ui.menu.label} className="menu__nav">
        <ul>
          {NAV.map((n) => (
            <li key={n.href} className="menu__item">
              <Link to={n.href} className="menu__link t-xl" aria-current={navCurrent(n.href, pathname)}>
                <span>{t.ui.nav[n.key]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <LanguageSwitcher variant="menu" />
    </dialog>
  );
}

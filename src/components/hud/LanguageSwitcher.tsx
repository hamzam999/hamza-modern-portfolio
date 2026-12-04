import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { saveChoice } from '@/i18n/choice';
import { LOCALES, NATIVE_NAME, SHORT, localePath } from '@/i18n/locales';
import { useLocation } from '@/i18n/router';
import { useLocale, useT } from '@/i18n/react';

/**
 * Language switcher. `header`: a pill button that opens a menu of the five languages (arrow keys, Home, End, Escape, outside
 * click). `list`: the same links as a plain inline list (phone menu, footer, no-JS). Each option is a real link to the same
 * page in the other language (`lang` and `hreflang` set, `aria-current` on the active one); picking one stores the choice and
 * never redirects on its own.
 */
export function LanguageSwitcher({ variant }: { variant: 'header' | 'list' }) {
  const locale = useLocale();
  const label = useT().lang;
  const { pathname, search, hash } = useLocation();
  const tail = (search || '') + (hash || '');
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('focusin', away); };
  }, [open]);
  useEffect(() => setOpen(false), [pathname]);

  const links = LOCALES.map((l) => (
    <a
      key={l}
      className="lang-sw__opt"
      href={localePath(l, pathname) + tail}
      lang={l}
      hrefLang={l}
      role={variant === 'header' ? 'menuitem' : undefined}
      aria-current={l === locale ? 'true' : undefined}
      tabIndex={variant === 'header' && l !== locale ? -1 : undefined}
      onClick={() => saveChoice(l)}
    >
      <span className="lang-sw__code" aria-hidden="true">{SHORT[l]}</span>
      <span className="lang-sw__name">{NATIVE_NAME[l]}</span>
    </a>
  ));

  if (variant === 'list') {
    return (
      <nav className="lang-sw lang-sw--list" aria-label={label.label}>
        <ul>{links.map((a, i) => <li key={i}>{a}</li>)}</ul>
      </nav>
    );
  }

  const items = () => Array.from(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
  const focusAt = (i: number) => {
    const list = items();
    list.forEach((el) => (el.tabIndex = -1));
    const el = list[(i + list.length) % list.length];
    if (el) { el.tabIndex = 0; el.focus(); }
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && open) { e.preventDefault(); setOpen(false); btn.current?.focus(); return; }
    const list = items();
    const i = list.indexOf(document.activeElement as HTMLElement);
    const k = e.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') {
      e.preventDefault();
      if (!open) { setOpen(true); requestAnimationFrame(() => focusAt(k === 'ArrowUp' ? list.length - 1 : LOCALES.indexOf(locale))); return; }
      focusAt(i < 0 ? 0 : i + (k === 'ArrowDown' ? 1 : -1));
    } else if (open && (k === 'Home' || k === 'End')) { e.preventDefault(); focusAt(k === 'Home' ? 0 : -1); }
    else if (open && k === 'Tab') setOpen(false);
  };

  return (
    <div className="lang-sw lang-sw--header" ref={root} onKeyDown={onKey}>
      <button
        ref={btn}
        type="button"
        className="topbar__btn lang-sw__btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="lang-menu"
        aria-label={`${SHORT[locale]}, ${label.label}: ${NATIVE_NAME[locale]}`}
        onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden="true">{SHORT[locale]}</span>
        <svg aria-hidden="true" viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m2 4 4 4 4-4" /></svg>
      </button>
      <div id="lang-menu" className="lang-sw__list" role="menu" aria-label={label.menuLabel} hidden={!open}>
        {links}
      </div>
    </div>
  );
}

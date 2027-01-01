import { useRef, type KeyboardEvent } from 'react';
import { saveChoice } from '@/i18n/choice';
import { LOCALES, NATIVE_NAME, SHORT, localePath } from '@/i18n/locales';
import { useLocation } from '@/i18n/router';
import { useLocale, useT } from '@/i18n/react';

/**
 * Language switcher. `header`: a native disclosure (details and summary, so it opens with Enter or Space and works without
 * script) listing the five languages. `list`: the same links as a plain inline list (phone menu, footer). Each option is a real
 * link to the same page in the other language (`lang` and `hreflang` set, `aria-current` on the active one); picking one stores
 * the choice and never redirects on its own.
 */
export function LanguageSwitcher({ variant }: { variant: 'header' | 'list' }) {
  const locale = useLocale();
  const label = useT().lang;
  const { pathname, search, hash } = useLocation();
  const tail = (search || '') + (hash || '');
  const box = useRef<HTMLDetailsElement>(null);

  const links = LOCALES.map((l) => (
    <a key={l} className="lang-sw__opt" href={localePath(l, pathname) + tail} lang={l} hrefLang={l} aria-current={l === locale ? 'true' : undefined} onClick={() => saveChoice(l)}>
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

  const close = (refocus: boolean) => {
    const d = box.current;
    if (!d?.open) return;
    d.open = false;
    if (refocus) d.querySelector('summary')?.focus();
  };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); close(true); } };
  // key={pathname}: the disclosure closes itself when the page changes.
  return (
    <details key={pathname} className="lang-sw lang-sw--header" ref={box} onKeyDown={onKey} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) close(false); }}>
      <summary className="topbar__btn lang-sw__btn" aria-label={`${SHORT[locale]}, ${label.label}: ${NATIVE_NAME[locale]}`}>
        <span aria-hidden="true">{SHORT[locale]}</span>
        <svg aria-hidden="true" viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m2 4 4 4 4-4" /></svg>
      </summary>
      <div className="lang-sw__list" role="group" aria-label={label.menuLabel}>{links}</div>
    </details>
  );
}

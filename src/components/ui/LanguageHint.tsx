import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import '@/content/i18n/en.register.late';
import { matchBrowserLocale } from '@/i18n/browser';
import { saveChoice } from '@/i18n/choice';
import { readChoice } from '@/i18n/read-choice';
import { NATIVE_NAME, fmt, localePath, splitPath, type Locale } from '@/i18n/locales';
import { useLocale, useT } from '@/i18n/react';

const BOT = /bot|crawl|spider|slurp|lighthouse|headless|preview|facebookexternalhit|pagespeed/i;

/**
 * A small dismissible pill for first-time visitors whose browser language is supported but differs from the page:
 * "Read this in Deutsch". It never redirects. It is fixed-position, so it causes no layout shift, and it is rendered only
 * after mount (no hint for bots or without script). Loaded lazily, so it is not part of the initial JS.
 */
export default function LanguageHint() {
  const locale = useLocale();
  const t = useT().late.hint;
  const label = useT().ui.switcher.label;
  const { pathname, search } = useLocation();
  const [target, setTarget] = useState<Locale | null>(null);

  useEffect(() => {
    if (BOT.test(navigator.userAgent) || (navigator as Navigator & { webdriver?: boolean }).webdriver) return setTarget(null);
    if (readChoice()) return setTarget(null);
    const m = matchBrowserLocale(navigator.languages?.length ? navigator.languages : [navigator.language]);
    setTarget(m && m !== locale ? m : null);
  }, [locale]);

  if (!target) return null;
  const href = localePath(target, splitPath(pathname).path) + (search || '');
  const [before, after] = fmt(t.text, { name: '\u0000' }).split('\u0000');
  return (
    <aside className="lang-hint" aria-label={label}>
      <a className="lang-hint__link" href={href} lang={target} hrefLang={target} onClick={() => saveChoice(target)}>
        <span lang={locale}>{before}</span>
        <bdi lang={target}>{NATIVE_NAME[target]}</bdi>
        <span lang={locale}>{after}</span>
      </a>
      <button type="button" className="lang-hint__x" aria-label={t.dismiss} onClick={() => { saveChoice(locale); setTarget(null); }}>
        <svg aria-hidden="true" viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m2 2 8 8M10 2l-8 8" /></svg>
      </button>
    </aside>
  );
}

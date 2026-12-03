import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useLocale } from '@/i18n/react';

function setMeta(selector: string, create: () => HTMLElement, attr: string, value: string | null) {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (value === null) return el?.remove();
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

/** Keeps title, description, canonical, robots and hreflang in step on client navigation. Crawlers read the prerendered HTML. */
export function Head() {
  const { pathname } = useLocation();
  const locale = useLocale();
  const first = useRef(true);
  useEffect(() => {
    // The first page's head is already in the prerendered HTML; the meta module (all titles and descriptions) loads on the first navigation.
    if (first.current) {
      first.current = false;
      if (document.documentElement.lang === locale) return; // prerendered for this language
    }
    let live = true;
    void import('./meta').then(({ getRouteMeta }) => {
      if (live) apply(getRouteMeta(pathname));
    });
    return () => { live = false; };
  }, [pathname, locale]);
  return null;
}

function apply(m: import('./meta').RouteMeta) {
  {
    document.title = m.title;
    const meta = (name: string) => () => Object.assign(document.createElement('meta'), { name });
    setMeta('meta[name="description"]', meta('description'), 'content', m.description || null);
    setMeta('meta[name="robots"]', meta('robots'), 'content', m.robots === 'noindex' ? 'noindex' : null);
    setMeta('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), 'href', m.canonical);
    // hreflang alternates: replace the set.
    document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((e) => e.remove());
    for (const a of m.alternates) {
      const l = Object.assign(document.createElement('link'), { rel: 'alternate', href: a.href });
      l.setAttribute('hreflang', a.locale);
      document.head.appendChild(l);
    }
  }
}
